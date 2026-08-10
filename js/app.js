/**
 * @fileoverview PharmaLens Global UI Behavior and Component Layer
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {

    // Cached elements
    let cachedElements = {
        toast: null,
        confirm: null,
        mobileDrawer: null,
        notificationBadge: null,
        popover: null
    };

    /**
     * Initializes global layout nodes and binds listeners
     */
    /**
     * Injects standard responsive overrides and resets to fix visual defects
     */
    function injectGlobalStyles() {
        const style = document.createElement("style");
        style.id = "pharmalens-global-overrides";
        style.innerHTML = `
            header button, header button *, nav button, nav button * {
                overflow: visible !important;
            }
            /* Dark mode scrollbars and input overrides for a premium feel */
            html.dark ::-webkit-scrollbar-track {
                background: #0f172a !important;
            }
            html.dark ::-webkit-scrollbar-thumb {
                background: #334155 !important;
                border-radius: 4px;
            }
        `;
        document.head.appendChild(style);
    }

    function init() {
        injectGlobalStyles();
        initNavigation();
        initResponsiveDrawer();
        initNotificationDropdown();
        initGlobalSearch();
        checkUrlParams();

        // Subscribe reactively to data state updates (Pub/Sub)
        window.addEventListener("pharma:data-updated", () => {
            initNotificationDropdown();
        });
    }

    /**
     * Displays a clean micro-animated toast notification
     * @param {string} message Text to display
     * @param {string} type Contextual styling: 'success' | 'error' | 'info'
     */
    function showToast(message, type = "success") {
        if (cachedElements.toast) {
            cachedElements.toast.remove();
        }

        const toast = document.createElement("div");
        toast.id = "pharmalens-toast";
        toast.className = `fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border text-body-sm font-semibold transition-all duration-300 transform translate-y-10 opacity-0`;
        
        if (type === "success") {
            toast.className += " bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]";
            toast.innerHTML = `<span class="material-symbols-outlined text-[20px] text-[#059669]">check_circle</span> <span>${message}</span>`;
        } else if (type === "error") {
            toast.className += " bg-error-container text-on-error-container border-error/20";
            toast.innerHTML = `<span class="material-symbols-outlined text-[20px] text-error">error</span> <span>${message}</span>`;
        } else {
            toast.className += " bg-surface-container border-outline-variant text-primary";
            toast.innerHTML = `<span class="material-symbols-outlined text-[20px]">info</span> <span>${message}</span>`;
        }

        document.body.appendChild(toast);
        cachedElements.toast = toast;

        // Slide in
        setTimeout(() => {
            toast.classList.remove("translate-y-10", "opacity-0");
        }, 50);

        // Auto dismiss
        setTimeout(() => {
            toast.classList.add("translate-y-10", "opacity-0");
            setTimeout(() => {
                if (toast) toast.remove();
            }, 300);
        }, 3000);
    }

    /**
     * Displays a customized confirmation modal sheet
     * @param {string} title Header title
     * @param {string} message Details content
     * @param {Function} onConfirm Action execution callback
     */
    function showConfirm(title, message, onConfirm) {
        if (cachedElements.confirm) {
            cachedElements.confirm.remove();
        }

        const backdrop = document.createElement("div");
        backdrop.id = "pharmalens-confirm";
        backdrop.className = "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 transition-opacity duration-200 opacity-0";
        backdrop.innerHTML = `
            <div class="bg-white rounded-2xl w-full max-w-sm p-6 flex flex-col gap-4 shadow-xl border border-outline-variant transform scale-95 transition-transform duration-200">
                <div class="flex items-start gap-3">
                    <div class="w-10 h-10 rounded-full bg-error-container flex-shrink-0 flex items-center justify-center text-error">
                        <span class="material-symbols-outlined">warning</span>
                    </div>
                    <div>
                        <h3 class="text-body-lg font-bold text-primary">${title}</h3>
                        <p class="text-body-sm text-on-surface-variant mt-1">${message}</p>
                    </div>
                </div>
                <div class="flex justify-end gap-3 pt-2">
                    <button id="confirm-cancel" class="px-4 py-2 border border-outline-variant text-[#0F172A] rounded-lg text-body-sm font-semibold hover:bg-surface-container-low transition-colors">Cancel</button>
                    <button id="confirm-yes" class="px-4 py-2 bg-error text-white rounded-lg text-body-sm font-semibold hover:opacity-90 transition-opacity">Confirm</button>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        cachedElements.confirm = backdrop;
        
        setTimeout(() => {
            backdrop.classList.remove("opacity-0");
            backdrop.querySelector(".bg-white").classList.remove("scale-95");
        }, 50);

        const close = () => {
            backdrop.classList.add("opacity-0");
            backdrop.querySelector(".bg-white").classList.add("scale-95");
            setTimeout(() => backdrop.remove(), 200);
        };

        document.getElementById("confirm-cancel").addEventListener("click", close);
        document.getElementById("confirm-yes").addEventListener("click", () => {
            if (typeof onConfirm === "function") {
                onConfirm();
            }
            close();
        });
    }

    /**
     * Binds and configures sidebars active highlights
     */
    function initNavigation() {
        const pageName = window.location.pathname.split("/").pop() || "index.html";
        
        const brandHeader = document.querySelector("header h1, header img");
        if (brandHeader) {
            brandHeader.classList.add("cursor-pointer");
            brandHeader.addEventListener("click", () => {
                window.location.href = "index.html";
            });
        }

        const navAnchors = document.querySelectorAll("nav a, aside nav a");
        navAnchors.forEach(a => {
            const href = a.getAttribute("href");
            if (!href || href === "#") return;
            
            if (href === pageName) {
                a.className = "border-l-2 border-secondary text-secondary font-bold bg-secondary-container/10 flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out rounded-r-lg";
                const icon = a.querySelector(".material-symbols-outlined");
                if (icon) {
                    icon.style.fontVariationSettings = "'FILL' 1";
                    icon.classList.add("text-secondary");
                }
            } else {
                a.className = "text-on-surface-variant dark:text-surface-variant flex items-center gap-3 px-4 py-3 hover:bg-surface-container-low dark:hover:bg-on-surface-variant transition-all duration-200 ease-in-out rounded-lg";
                const icon = a.querySelector(".material-symbols-outlined");
                if (icon) {
                    icon.style.fontVariationSettings = "'FILL' 0";
                    icon.classList.remove("text-secondary");
                }
            }
        });

        // Sync dark theme class preference
        const isDark = localStorage.getItem("dark_theme") === "true";
        if (isDark) {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
    }

    /**
     * Handles mobile responsive navigation overlays
     */
    function initResponsiveDrawer() {
        const burgerBtn = document.querySelector("header span.material-symbols-outlined[data-icon='menu']");
        if (!burgerBtn) return;
        
        burgerBtn.addEventListener("click", () => {
            let drawer = document.getElementById("mobile-drawer");
            if (drawer) {
                drawer.classList.remove("translate-x-full");
            } else {
                drawer = document.createElement("div");
                drawer.id = "mobile-drawer";
                drawer.className = "fixed inset-0 z-50 bg-slate-900/60 flex justify-end transition-opacity duration-300";
                
                const pageName = window.location.pathname.split("/").pop() || "index.html";
                const activeClass = "border-l-2 border-secondary text-secondary font-bold bg-secondary-container/10";
                const inactiveClass = "text-on-surface-variant hover:bg-surface-container-low";
                
                drawer.innerHTML = `
                    <div class="w-64 bg-white h-full flex flex-col p-4 shadow-xl border-l border-outline-variant transform transition-transform duration-300">
                        <div class="flex justify-between items-center mb-6">
                            <span class="text-headline-md font-bold text-primary">Menu</span>
                            <button class="p-1 hover:bg-surface-container rounded-md" onclick="document.getElementById('mobile-drawer').remove()">
                                <span class="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <nav class="flex flex-col gap-2">
                            <a href="index.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'index.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">dashboard</span> Dashboard
                            </a>
                            <a href="medicines.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'medicines.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">medication</span> Medicines
                            </a>
                            <a href="inventory.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'inventory.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">inventory_2</span> Inventory
                            </a>
                            <a href="sales.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'sales.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">payments</span> Sales
                            </a>
                            <a href="billing.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'billing.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">receipt_long</span> Billing
                            </a>
                            <a href="analytics.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'analytics.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">analytics</span> Analytics
                            </a>
                            <a href="expiry.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'expiry.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">event_busy</span> Expiry Management
                            </a>
                            <a href="alerts.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'alerts.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">notifications_active</span> Alerts
                            </a>
                            <a href="ai-analyst.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'ai-analyst.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">psychology</span> AI Business Analyst
                            </a>
                            <a href="settings.html" class="flex items-center gap-3 px-4 py-3 rounded-lg ${pageName === 'settings.html' ? activeClass : inactiveClass}">
                                <span class="material-symbols-outlined">settings</span> Settings
                            </a>
                        </nav>
                    </div>
                `;
                
                document.body.appendChild(drawer);
                cachedElements.mobileDrawer = drawer;
                
                drawer.addEventListener("click", (e) => {
                    if (e.target === drawer) {
                        drawer.remove();
                    }
                });
            }
        });
    }

    /**
     * Renders notifications numbers and activates hover drop sheets
     */
    function initNotificationDropdown() {
        const notifyBtn = document.querySelector("header button[onclick*='alerts.html']");
        if (!notifyBtn) return;

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        const unreadAlerts = store ? store.alerts.filter(a => !a.read) : [];
        const unreadCount = unreadAlerts.length;

        const oldBadge = notifyBtn.querySelector(".badge");
        if (oldBadge) oldBadge.remove();

        // Ensure parent button overflow is visible so badge is not clipped
        notifyBtn.style.position = "relative";
        notifyBtn.style.overflow = "visible";

        if (unreadCount > 0) {
            const badge = document.createElement("span");
            badge.className = "badge absolute -top-1 -right-1 w-4 h-4 bg-error text-white text-[10px] rounded-full flex items-center justify-center font-bold font-data-mono z-10 animate-bounce";
            badge.textContent = unreadCount;
            notifyBtn.appendChild(badge);
            cachedElements.notificationBadge = badge;
        }

        if (window.innerWidth >= 1024) {
            notifyBtn.removeAttribute("onclick");
            
            // Clean old listeners to prevent duplicates
            const newBtn = notifyBtn.cloneNode(true);
            newBtn.style.position = "relative";
            newBtn.style.overflow = "visible";
            notifyBtn.parentNode.replaceChild(newBtn, notifyBtn);
            
            newBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                toggleNotificationDropdown(newBtn, unreadAlerts);
            });
        }
    }

    /**
     * Populate the dropdown list container with unread notifications HTML
     */
    function populateDropdownList(container, unreadAlerts) {
        let listContent = "";
        if (unreadAlerts.length === 0) {
            listContent = `
                <div class="p-6 text-center text-on-surface-variant dark:text-slate-400 flex flex-col items-center justify-center">
                    <span class="material-symbols-outlined text-outline text-3xl mb-1">notifications_off</span>
                    <span class="text-body-sm">No new notifications.</span>
                </div>
            `;
        } else {
            unreadAlerts.slice(0, 4).forEach(alert => {
                let color = "text-secondary dark:text-secondary-fixed-dim";
                if (alert.type === "stock") color = "text-error";
                if (alert.type === "expiry") color = "text-[#d97706]";
                
                listContent += `
                    <div class="p-3.5 border-b border-outline-variant/30 dark:border-outline/20 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors flex justify-between gap-3 items-center cursor-pointer" onclick="location.href='alerts.html'">
                        <div class="flex gap-2.5 items-center flex-1 min-w-0">
                            <span class="material-symbols-outlined text-lg ${color} shrink-0">priority_high</span>
                            <div class="flex-1 min-w-0">
                                <p class="text-body-sm font-semibold text-primary dark:text-inverse-primary truncate">${alert.title}</p>
                                <p class="text-xs text-on-surface-variant dark:text-slate-400 truncate">${alert.description}</p>
                            </div>
                        </div>
                        <button class="text-xs text-secondary dark:text-secondary-fixed-dim hover:underline font-semibold shrink-0 cursor-pointer" onclick="event.stopPropagation(); PharmaLens.App.markRead('${alert.id}')">Read</button>
                    </div>
                `;
            });
        }
        container.innerHTML = listContent;
    }

    /**
     * Toggle fixed dropdown popover for header warnings list
     */
    function toggleNotificationDropdown(btn, unreadAlerts) {
        const existingMenu = document.getElementById("notification-dropdown-menu");
        if (existingMenu) {
            existingMenu.remove();
            return;
        }

        const menu = document.createElement("div");
        menu.id = "notification-dropdown-menu";
        // Use fixed layout positioned relative to viewport; styled for light/dark theme
        menu.className = "fixed w-80 bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl border border-outline-variant dark:border-outline z-50 flex flex-col overflow-hidden max-h-[400px]";
        
        menu.innerHTML = `
            <div class="p-3 bg-surface dark:bg-slate-800 border-b border-outline-variant dark:border-outline flex justify-between items-center">
                <span class="text-xs font-label-caps text-primary dark:text-inverse-primary">Unread Notifications</span>
                <button class="text-xs text-secondary dark:text-secondary-fixed-dim hover:underline cursor-pointer" onclick="location.href='alerts.html'">View All</button>
            </div>
            <div class="flex-1 overflow-y-auto" id="dropdown-list-container">
            </div>
        `;

        const listContainer = menu.querySelector("#dropdown-list-container");
        populateDropdownList(listContainer, unreadAlerts);

        document.body.appendChild(menu);

        const closeListener = () => {
            menu.remove();
            document.removeEventListener("click", closeListener);
        };
        
        const rect = btn.getBoundingClientRect();
        menu.style.top = `${rect.bottom + 8}px`;
        // Align right side of menu with right side of button to prevent overflow off-screen
        menu.style.right = `${window.innerWidth - rect.right}px`;

        document.addEventListener("click", closeListener);
        menu.addEventListener("click", (e) => e.stopPropagation());
    }

    /**
     * Mark an alert notification as read from the nav bar dropdown menu
     */
    function markRead(id) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (store) {
            store.markAlertRead(id);
        }
        initNotificationDropdown();

        // Dynamically refresh the dropdown's content if the menu is open
        const menu = document.getElementById("notification-dropdown-menu");
        if (menu) {
            const listContainer = menu.querySelector("#dropdown-list-container");
            const freshUnreadAlerts = store ? store.alerts.filter(a => !a.read) : [];
            if (listContainer) {
                populateDropdownList(listContainer, freshUnreadAlerts);
            }
        }

        if (window.location.pathname.includes("alerts.html")) {
            // Trigger refresh via pub/sub or callback if available
            window.dispatchEvent(new CustomEvent("pharma:alerts-updated"));
        }
    }

    /**
     * Set up global lookup searches (debounced)
     */
    function initGlobalSearch() {
        const searchInputs = document.querySelectorAll("input[placeholder*='Search']");
        searchInputs.forEach(input => {
            if (input.id === "searchInput" || input.id === "chatInput" || input.id === "medicineSearch") return;
            
            // Professional input debouncer (250ms delay)
            let timer = null;
            input.addEventListener("input", (e) => {
                clearTimeout(timer);
                timer = setTimeout(() => {
                    const query = e.target.value.toLowerCase().trim();
                    showGlobalSearchResults(input, query);
                }, 250);
            });
        });
    }

    function showGlobalSearchResults(input, query) {
        if (cachedElements.popover) {
            cachedElements.popover.remove();
        }

        if (!query) return;

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const matchedMeds = store.medicines.filter(m => 
            m.name.toLowerCase().includes(query) || 
            m.genericName.toLowerCase().includes(query) ||
            m.category.toLowerCase().includes(query)
        ).slice(0, 3);

        const matchedBills = store.sales.filter(b => 
            b.id.toLowerCase().includes(query) || 
            b.paymentMethod.toLowerCase().includes(query)
        ).slice(0, 3);

        if (matchedMeds.length === 0 && matchedBills.length === 0) return;

        const container = document.createElement("div");
        container.id = "search-results-popover";
        container.className = "absolute bg-white border border-outline-variant rounded-xl shadow-xl z-50 w-80 p-2 flex flex-col gap-2 max-h-[300px] overflow-y-auto";

        let html = "";
        if (matchedMeds.length > 0) {
            html += `<div class="p-1 text-xs font-label-caps text-on-surface-variant border-b border-outline-variant/30">Medicines</div>`;
            matchedMeds.forEach(m => {
                html += `
                    <a href="medicines.html?search=${encodeURIComponent(m.name)}" class="p-2 hover:bg-surface-container transition-colors rounded-lg flex items-center justify-between text-body-sm">
                        <div>
                            <p class="font-semibold text-primary">${m.name}</p>
                            <p class="text-xs text-on-surface-variant">${m.category}</p>
                        </div>
                        <span class="text-xs text-secondary font-semibold font-data-mono">Stock: ${m.currentStock}</span>
                    </a>
                `;
            });
        }

        if (matchedBills.length > 0) {
            html += `<div class="p-1 text-xs font-label-caps text-on-surface-variant border-b border-outline-variant/30 mt-2">Transactions</div>`;
            matchedBills.forEach(b => {
                html += `
                    <a href="sales.html?search=${encodeURIComponent(b.id)}" class="p-2 hover:bg-surface-container transition-colors rounded-lg flex items-center justify-between text-body-sm">
                        <div>
                            <p class="font-semibold text-primary">${b.id}</p>
                            <p class="text-xs text-on-surface-variant">${b.date} • ${b.time}</p>
                        </div>
                        <span class="text-xs text-[#059669] font-bold font-data-mono">₹${b.total.toFixed(2)}</span>
                    </a>
                `;
            });
        }

        container.innerHTML = html;
        document.body.appendChild(container);
        cachedElements.popover = container;

        const rect = input.getBoundingClientRect();
        container.style.top = `${rect.bottom + window.scrollY + 6}px`;
        container.style.left = `${rect.left + window.scrollX}px`;
        container.style.width = `${rect.width}px`;

        const clickAway = () => {
            container.remove();
            document.removeEventListener("click", clickAway);
        };
        document.addEventListener("click", clickAway);
        container.addEventListener("click", (e) => e.stopPropagation());
    }

    function checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        if (params.get("added") === "true") {
            showToast("Medicine added successfully.");
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    // Export public APIs to the namespace
    namespace.showToast = showToast;
    namespace.showConfirm = showConfirm;
    namespace.markRead = markRead;
    namespace.initNotificationDropdown = initNotificationDropdown;

    // Backwards compatible mapping to global namespace
    window.showToast = showToast;
    window.showConfirm = showConfirm;

    // Run UI initialization on load
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.App = window.PharmaLens.App || {});
