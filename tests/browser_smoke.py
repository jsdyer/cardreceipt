"""Exercise the built Card Receipt at its project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
import shutil
import tempfile
import threading

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_page(browser, url, screenshots):
    page = browser.new_page(viewport={"width": 1280, "height": 950})
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Test the independent app without loading the host's navigation and counter.
    page.route("**/assets/tool-metrics.js", lambda route: route.fulfill(body="", content_type="text/javascript"))
    page.goto(url)
    page.set_default_timeout(20000)
    field = page.locator
    field("#net-b").wait_for()
    page.on("request", lambda request: requests.append(request.url))

    def check_totals(a, b):
        assert field("#net-a").inner_text() == a
        assert field("#net-b").inner_text() == b

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    check_totals("$270.00", "$367.00")
    assert "$97.00" in field("#gap").inner_text()
    assert "$53.00" in field("#alternate").inner_text()
    assert field("#annual").inner_text() == "$18,000.00"
    assert field("#pointValue-a").is_hidden()
    fits()
    page.screenshot(path=screenshots / "desktop.png", full_page=True)
    receipt = page.pdf(format="Letter")
    assert len(re.findall(rb"/Type\s*/Page\b", receipt)) == 1
    assert not field("#audit").evaluate("el => el.open")
    field("#over-time").click()
    check_totals("$810.00", "$801.00")
    assert "Card A comes out $9.00 ahead" in field("#gap").inner_text()
    field("#horizons button").nth(1).click()
    check_totals("$540.00", "$584.00")
    assert field("#paper-b .fee").inner_text() == "-$198.00"
    assert field("#paper-b .bonus").inner_text() == "$150.00"
    assert not field("#annual-note").is_visible()  # breakdown closed
    assert len(re.findall(rb"/Type\s*/Page\b", page.pdf(format="Letter"))) == 1
    field("#audit summary").click()
    assert field("#annual-note").is_visible()
    field("#audit summary").click()
    field("#ongoing").click()
    check_totals("$270.00", "$217.00")
    field("#balance").fill("1000")
    check_totals("$70.00", "$97.00")
    field("#months").fill("6")
    check_totals("$170.00", "$157.00")
    field("#reset").click()
    field("#paper-b .edit").click()
    assert page.url.endswith("#editor-b")
    field("#waive-b").check()
    check_totals("$270.00", "$466.00")
    field("#additional-b").fill("75")
    check_totals("$270.00", "$391.00")
    field("#additional-b").fill("0")
    field("#threshold-b").fill("4500.01")
    assert "Bonus missed" in field("#paper-b .reason").inner_text()
    check_totals("$270.00", "$316.00")
    field("#pointValue-b").fill("0.5")
    check_totals("$270.00", "$158.00")
    field("#kind-b").select_option("cash")
    assert field("#pointValue-b").is_hidden()
    check_totals("$270.00", "$316.00")
    field("#cap-groceries-b").fill("")
    check_totals("$270.00", "$336.00")
    field("#cap-groceries-b").fill("0")
    check_totals("$270.00", "$216.00")
    field("#rate-groceries-b").fill("<script>")
    assert field("#receipts").is_hidden()
    assert field("#print").is_disabled()
    field("#fix").click()
    assert field("#rate-groceries-b").evaluate("el => el === document.activeElement")
    field("#reset").click()
    assert field("#kind-b").input_value() == "points"
    check_totals("$270.00", "$367.00")
    field("#audit summary").click()
    assert "$5,000.00 at 3 pts/$ + $1,000.00 at base" in field("#audit-b").inner_text()
    field("#reset").click()

    for width in (910, 710, 390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        fits()
        if width == 390:
            page.evaluate("window.scrollTo(0, 0)")
            assert field("#groceries").bounding_box()["y"] < 844
            page.screenshot(path=screenshots / "mobile.png", full_page=True)
            field("#groceries").fill("0")
            check_totals("$180.00", "$207.00")
            field("#ongoing").click()
            check_totals("$180.00", "$57.00")
            for key in ("dining", "fuel", "transit", "bills", "other"):
                field("#" + key).fill("0")
            check_totals("$0.00", "-$99.00")
            assert "No purchases" in field("#paper-a").inner_text()
            field("#balance").fill("1000")
            assert field("#warning").is_visible()
            field("#balance").fill("-1")
            assert field("#balance").get_attribute("aria-invalid") == "true"
            field("#reset").click()

    assert "52,000" in field("#cap-detail").inner_text()
    assert "Cash ahead" in field("#cap-result").inner_text()
    field('[data-months="12"]').click()
    assert "60,000" in field("#cap-detail").inner_text()
    assert "Points ahead" in field("#cap-result").inner_text()
    field('[data-months="6"]').click()
    field('[name="assume"]').select_option('no')
    assert "earn base only" in field("#cap-both").inner_text()
    field('#cap-rows input').first.fill('-1')
    assert "Check" in field("#cap-result").inner_text()
    fits()
    assert not requests, requests
    assert not errors, errors
    assert not page.evaluate("localStorage.length || sessionStorage.length")
    page.close()


def check_months(browser, root, screenshots):
    """The public monthly page works independently of the annual calculator."""
    page = browser.new_page(viewport={"width": 1280, "height": 910})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/assets/tool-metrics.js", lambda route: route.fulfill(body="", content_type="text/javascript"))
    page.goto(root + "monthly-cap/")
    page.set_default_timeout(20000)
    find = page.locator
    find("#cap-print").wait_for()
    outgoing = []
    page.on("request", lambda request: outgoing.append(request.url))
    assert "Cash ahead by $29.00" == find("#cap-result").inner_text()
    assert "$80.00 more" in find("#even").inner_text()
    assert "$421.00" in find("#point-net").inner_text()
    assert "$450.00" in find("#cash-net").inner_text()
    assert "$500.00 over" in find("#month-summary").inner_text()
    page.screenshot(path=screenshots / "monthly.png")
    find(".month-mark").nth(8).click()
    assert "Sep" in find("#month-summary").inner_text()
    find("#month-edit").click()
    assert page.evaluate("document.activeElement.getAttribute('aria-label')") == "Sep Groceries"
    find('[data-months="12"]').click()
    assert find("#cap-result").inner_text() == "Points ahead by $51.00"
    find('[name="extra"]').fill("52")
    assert find("#cap-result").inner_text() == "Cash ahead by $1.00"
    find('[data-months="4"]').click()
    assert find('[name="extra"]').input_value() == "52"
    assert find("#cap-result").inner_text() == "Cash ahead by $81.00"
    find("#cap-reset").click()
    assert find("#cap-result").inner_text() == "Cash ahead by $29.00"
    pdf = page.pdf(format="Letter")
    assert len(re.findall(rb"/Type\s*/Page\b", pdf)) == 1
    find('[data-months="6"]').click()
    assert "cash ahead by $69.00" in find("#cap-both").inner_text()
    find('[name="assume"]').select_option("no")
    assert find("#cap-result").inner_text() == "Cash ahead by $69.00"
    find('[data-months="0"]').click()
    assert "$0.00 spent" in find("#cap-detail").inner_text()
    assert "%" not in find("#point-net").inner_text()
    find("#undo").click()
    assert "48,000 points" in find("#cap-detail").inner_text()
    find('#cap-rows input').first.fill("-1")
    assert find('#cap-print').is_disabled()
    assert find('#plot').is_hidden()
    assert find('#point-net').inner_text() == ""
    find('#cap-error button').click()
    assert page.evaluate("document.activeElement.getAttribute('aria-label')") == "Jan Groceries"
    find('[data-months="2"]').click()
    assert "$250.00 over" in find("#month-summary").inner_text()
    assert "Excluded $300.00" in find("#cap-spending").inner_text()
    for width in (960, 810, 691, 390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        if width == 390:
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=screenshots / "monthly-mobile.png")
    find('[aria-label="Jan Dining"]').fill("600")
    find("#copy-jan").click()
    assert find('[aria-label="Dec Dining"]').input_value() == "600"
    assert "$1,200.00 over cap" in find("#cap-spending").inner_text()
    find("#undo").click()
    assert find('[aria-label="Dec Dining"]').input_value() == "750"
    assert not outgoing, outgoing
    assert not errors, errors
    assert not page.evaluate("localStorage.length || sessionStorage.length")
    page.close()


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "cardreceipt")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                check_page(browser, f"http://127.0.0.1:{server.server_port}/cardreceipt/", screenshots)
                check_months(browser, f"http://127.0.0.1:{server.server_port}/cardreceipt/", screenshots)
                browser.close()
            print("Passed desktop, phone, print, examples, validation and local-only calculations")
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
