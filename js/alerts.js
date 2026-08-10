/**
 * @fileoverview PharmaLens Alerts Feed Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let currentAlertsFilter = "all";

    // Cache elements
    let elements = {
        feed: null,
        unreadBadge: null,
        tabContainer: null
    };

    /**
     * Initializes elements on load
     */
    function init() {
        cacheDOM();
        renderAlertsFeed();

        // Reactive repaint on state update
        window.addEventListener("pharma:data-updated", renderAlertsFeed);
        
        // Listen to dropdown changes
        window.addEventListener("pharma:alerts-updated", renderAlertsFeed);
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.feed = document.getElementById("alertsFeed");
        elements.unreadBadge = document.getElementById("unreadCount");
        elements.tabContainer = document.getElementById("alertsTabGroup");
    }

    /**
     * Filters alerts list by urgency categories
     */
    function filterAlerts(type) {
        currentAlertsFilter = type;
        
        if (elements.tabContainer) {
            const buttons = elements.tabContainer.querySelectorAll("button");
            buttons.forEach(btn => {
                const btnText = btn.textContent.toLowerCase();
                if (btnText.includes(type) || (type === 'all' && btnText.includes('all'))) {
                    btn.className = "px-6 py-3 border-b-2 border-secondary text-secondary text-body-sm font-semibold whitespace-nowrap active-tab";
                } else {
                    btn.className = "px-6 py-3 text-on-surface-variant hover:text-primary transition-colors text-body-sm font-medium whitespace-nowrap";
                }
            });
        }

        renderAlertsFeed();
    }

    /**
     * Renders alert notification cards using DocumentFragment
     */
    function renderAlertsFeed() {
        if (!elements.feed) return;

        elements.feed.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const alerts = store.alerts;
        
        const unreadCount = alerts.filter(a => !a.read).length;
        if (elements.unreadBadge) {
            elements.unreadBadge.textContent = unreadCount;
            elements.unreadBadge.style.display = unreadCount > 0 ? "inline-block" : "none";
        }

        const filtered = alerts.filter(alert => {
            if (currentAlertsFilter === "all") return true;
            return alert.type === currentAlertsFilter;
        });

        if (filtered.length === 0) {
            elements.feed.innerHTML = `
                <div class="py-16 text-center text-on-surface-variant bg-surface-container-lowest dark:bg-slate-900/50 border border-outline-variant rounded-xl flex flex-col items-center justify-center">
                    <span class="material-symbols-outlined text-outline text-4xl mb-1">notifications_off</span>
                    <p class="text-body-sm font-semibold">No alerts in this category.</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.forEach(alert => {
            const itemDiv = document.createElement("div");
            
            let typeBadge = "System • Notification";
            let typeColor = "text-on-surface-variant";
            let cardBorder = "border-l-4 border-outline border-y border-r border-outline-variant";
            let bgClass = "bg-surface-container-lowest";
            let icon = "info";
            let iconClass = "bg-surface-container-high text-on-surface-variant";
            let actionBtnHtml = "";

            if (alert.type === "stock") {
                typeBadge = "Critical • Inventory";
                typeColor = "text-error";
                cardBorder = "alert-red border-l-4 border-l-error";
                icon = "warning";
                iconClass = "bg-error-container text-error";
                actionBtnHtml = `<button class="flex-1 md:flex-none bg-error text-white px-4 py-2 rounded-lg text-body-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer" onclick="location.href='inventory.html'">Review Inventory</button>`;
            } else if (alert.type === "expiry") {
                typeBadge = "Warning • Expiry";
                typeColor = "text-[#d97706]";
                cardBorder = "alert-amber border-l-4 border-l-[#d97706]";
                icon = "event_busy";
                iconClass = "bg-[#fef3c7] text-[#d97706]";
                actionBtnHtml = `<button class="flex-1 md:flex-none bg-primary text-white px-4 py-2 rounded-lg text-body-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer" onclick="location.href='expiry.html'">Review Batch</button>`;
            } else if (alert.type === "sales") {
                typeBadge = "Insight • Sales";
                typeColor = "text-[#059669]";
                cardBorder = "alert-green border border-outline-variant";
                icon = "trending_up";
                iconClass = "bg-[#ECFDF5] text-[#059669]";
                actionBtnHtml = `<button class="flex-1 md:flex-none bg-[#0F172A] text-white px-4 py-2 rounded-lg text-body-sm font-semibold hover:bg-[#1e293b] transition-colors cursor-pointer" onclick="location.href='analytics.html'">View Analytics</button>`;
            }

            let readClass = "";
            let dismissBtnText = "Dismiss";
            if (alert.read) {
                readClass = " opacity-70";
                dismissBtnText = "Delete";
            } else {
                actionBtnHtml = `<button class="flex-1 md:flex-none border border-outline-variant bg-transparent text-secondary px-4 py-2 rounded-lg text-body-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer" onclick="PharmaLens.Alerts.markReadLocal('${alert.id}')">Mark Read</button> ` + actionBtnHtml;
            }

            itemDiv.className = `glass-card rounded-xl p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between shadow-sm hover:shadow-md transition-all duration-200 alert-item ${cardBorder} ${bgClass} ${readClass}`;
            itemDiv.id = `alert-card-${alert.id}`;
            
            itemDiv.innerHTML = `
                <div class="flex gap-4 items-start md:items-center flex-1">
                    <div class="w-10 h-10 rounded-full ${iconClass} flex-shrink-0 flex items-center justify-center mt-1 md:mt-0">
                        <span class="material-symbols-outlined">${icon}</span>
                    </div>
                    <div class="flex-1">
                        <div class="flex justify-between items-baseline mb-1">
                            <span class="text-label-caps font-label-caps ${typeColor} tracking-wider font-semibold">${typeBadge}</span>
                            <span class="text-label-caps font-label-caps text-on-surface-variant">${alert.time}</span>
                        </div>
                        <h3 class="text-body-lg font-bold text-primary mb-1">${alert.title}</h3>
                        <p class="text-body-sm text-on-surface-variant">${alert.description}</p>
                    </div>
                </div>
                <div class="mt-4 md:mt-0 md:ml-4 flex-shrink-0 flex gap-2 justify-end">
                    <button class="flex-1 md:flex-none border border-outline-variant bg-transparent text-primary px-4 py-2 rounded-lg text-body-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer" onclick="PharmaLens.Alerts.dismissAlertLocal(this, '${alert.id}')">
                        ${dismissBtnText}
                    </button>
                    ${actionBtnHtml}
                </div>
            `;
            fragment.appendChild(itemDiv);
        });

        elements.feed.appendChild(fragment);
    }

    /**
     * Mark single alert read
     */
    function markReadLocal(id) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (store) {
            store.markAlertRead(id);
        }

        const app = window.PharmaLens.App;
        if (app) {
            app.showToast("Notification marked as read.", "success");
            app.initNotificationDropdown();
        } else if (typeof showToast === "function") {
            showToast("Notification marked as read.", "success");
        }

        renderAlertsFeed();
    }

    /**
     * Mark all notifications read
     */
    function markAllAsRead() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (store) {
            store.markAllAlertsRead();
        }

        const app = window.PharmaLens.App;
        if (app) {
            app.showToast("All notifications marked as read.", "success");
            app.initNotificationDropdown();
        } else if (typeof showToast === "function") {
            showToast("All notifications marked as read.", "success");
        }

        renderAlertsFeed();
    }

    /**
     * Removes notification with animation
     */
    function dismissAlertLocal(btn, id) {
        const card = document.getElementById(`alert-card-${id}`);
        if (card) {
            card.style.transform = "translateX(50px)";
            card.style.opacity = "0";
            setTimeout(() => {
                const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
                if (store) {
                    store.deleteAlert(id);
                }

                const app = window.PharmaLens.App;
                if (app) {
                    app.showToast("Notification dismissed.", "info");
                    app.initNotificationDropdown();
                } else if (typeof showToast === "function") {
                    showToast("Notification dismissed.", "info");
                }

                renderAlertsFeed();
            }, 200);
        }
    }

    // Export endpoints
    namespace.filterAlerts = filterAlerts;
    namespace.markReadLocal = markReadLocal;
    namespace.markAllAsRead = markAllAsRead;
    namespace.dismissAlertLocal = dismissAlertLocal;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Alerts = window.PharmaLens.Alerts || {});
