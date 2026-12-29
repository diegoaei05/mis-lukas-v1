const root = document.documentElement;
const themeButton = document.getElementById('theme');

function applyTheme(theme) {
    const isDark = theme === 'dark';
    root.dataset.theme = theme;
    themeButton.textContent = isDark ? 'Light theme' : 'Dark theme';
    themeButton.setAttribute('aria-pressed', String(isDark));
}

function savedTheme() {
    try {
        return localStorage.getItem('design-system-theme');
    } catch {
        return null;
    }
}

applyTheme(savedTheme() === 'dark' ? 'dark' : 'light');

themeButton.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);

    try {
        localStorage.setItem('design-system-theme', theme);
    } catch {
        // The theme still changes for this page when storage is unavailable.
    }
});

document.querySelectorAll('[data-chips]').forEach((group) => {
    const chips = [...group.querySelectorAll('.filter-chip')];
    const setPressed = (chip, pressed) => {
        chip.classList.toggle('selected', pressed);
        chip.setAttribute('aria-pressed', String(pressed));
    };

    group.addEventListener('click', ({ target }) => {
        const chip = target.closest('.filter-chip');

        if (chip === null) {
            return;
        }

        const all = chips[0];

        if (chip === all) {
            chips.forEach((item) => setPressed(item, item === all));

            return;
        }

        setPressed(chip, chip.getAttribute('aria-pressed') !== 'true');
        setPressed(
            all,
            chips.slice(1).every((item) => item.getAttribute('aria-pressed') !== 'true'),
        );
    });
});

document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (selected) => {
        tabs.forEach((tab) => {
            const isSelected = tab === selected;
            tab.classList.toggle('selected', isSelected);
            tab.setAttribute('aria-selected', String(isSelected));
            tab.tabIndex = isSelected ? 0 : -1;
            document.getElementById(tab.getAttribute('aria-controls')).hidden = !isSelected;
        });
    };

    list.addEventListener('click', ({ target }) => {
        const tab = target.closest('[role="tab"]');

        if (tab !== null) {
            select(tab);
        }
    });
    list.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];

        if (step === undefined) {
            return;
        }

        event.preventDefault();
        const next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
        select(next);
        next.focus();
    });
});

document.querySelectorAll('[data-opens]').forEach((trigger) => {
    trigger.addEventListener('click', () => document.getElementById(trigger.dataset.opens).showModal());
});
