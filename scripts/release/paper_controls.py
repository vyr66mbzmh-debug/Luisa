"""Drive the same visible level buttons in browser tests and release checks."""


def select_levels(page, *values):
    chosen = [v for v in values if v]
    toggle = page.locator('#toggle-levels')
    if toggle.inner_text() == 'Select all':
        toggle.click()
    if chosen:
        toggle.click()
        for level in chosen:
            page.locator(f'#levels input[value="{level}"]').check()
    checked = page.locator('#levels input:checked')
    assert checked.count() == (len(chosen) or 4)
    assert page.locator('#papers-difficulty').evaluate(
        'el => el.classList.contains("filter-active")') == (0 < len(chosen) < 4)
