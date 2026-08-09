/**
 * @fileoverview PharmaLens AI Business Analyst Chat Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    // Cache elements
    let elements = {
        input: null,
        feed: null,
        suggestions: null,
        canvas: null
    };

    /**
     * Initializes DOM lookups on load
     */
    function init() {
        cacheDOM();
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.input = document.getElementById("chatInput");
        elements.feed = document.getElementById("chatFeed");
        elements.suggestions = document.getElementById("suggestionsBox");
        elements.canvas = document.getElementById("chatCanvas");
    }

    /**
     * Handles prompt suggestion bubble clicks
     */
    function askSuggestion(question) {
        if (!elements.input) cacheDOM();
        if (elements.input) {
            elements.input.value = question;
            sendMessage();
        }
    }

    function handleKeydown(event) {
        if (event.key === "Enter") {
            sendMessage();
        }
    }

    /**
     * appends the message query and runs data aggregate algorithms
     */
    function sendMessage() {
        if (!elements.input) cacheDOM();
        if (!elements.input) return;

        const query = elements.input.value.trim();
        if (!query) return;

        appendUserMessage(query);
        elements.input.value = "";

        if (elements.suggestions) {
            elements.suggestions.style.display = "none";
        }

        showTypingIndicator();

        setTimeout(() => {
            removeTypingIndicator();
            const replyHtml = askBusinessAnalyst(query);
            appendAiMessage(replyHtml);
        }, 1200);
    }

    function appendUserMessage(text) {
        if (!elements.feed) return;

        const div = document.createElement("div");
        div.className = "flex justify-end transition-all duration-300";
        div.innerHTML = `
            <div class="bg-primary text-on-primary rounded-2xl rounded-tr-none p-4 max-w-[80%] shadow-md">
                <p class="text-body-md text-white font-medium">${escapeHtml(text)}</p>
            </div>
        `;
        elements.feed.appendChild(div);
        scrollToBottom();
    }

    function showTypingIndicator() {
        if (!elements.feed) return;

        const div = document.createElement("div");
        div.className = "flex items-start gap-4 transition-all duration-300";
        div.id = "typingIndicator";
        div.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-secondary-container/20 flex items-center justify-center shrink-0 border border-secondary/30 text-secondary">
                <span class="material-symbols-outlined animate-spin">sync</span>
            </div>
            <div class="bg-surface border border-outline-variant rounded-2xl rounded-tl-none p-4 shadow-sm text-body-sm text-on-surface-variant font-medium">
                AI Analyst is crunching database metrics...
            </div>
        `;
        elements.feed.appendChild(div);
        scrollToBottom();
    }

    function removeTypingIndicator() {
        const indicator = document.getElementById("typingIndicator");
        if (indicator) indicator.remove();
    }

    function appendAiMessage(htmlContent) {
        if (!elements.feed) return;

        const div = document.createElement("div");
        div.className = "flex items-start gap-4 transition-all duration-300";
        div.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-secondary-container/20 flex items-center justify-center shrink-0 border border-secondary/30 text-secondary mt-1">
                <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">psychology</span>
            </div>
            <div class="flex-1 space-y-4">
                ${htmlContent}
            </div>
        `;
        elements.feed.appendChild(div);
        scrollToBottom();
    }

    function scrollToBottom() {
        if (elements.canvas) {
            elements.canvas.scrollTo({ top: elements.canvas.scrollHeight, behavior: "smooth" });
        }
    }

    /**
     * AI Analyst response decision engine
     */
    function askBusinessAnalyst(question) {
        const q = question.toLowerCase();
        
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return "<p>Data store unavailable.</p>";

        const medicines = store.medicines;
        const sales = store.sales;
        const settings = store.settings;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);

        // 1. Reorders
        if (q.includes("reorder") || q.includes("replenish") || q.includes("buy")) {
            const lowStockMeds = medicines.filter(m => m.currentStock <= m.minimumStock);
            
            let answerText = "";
            let dataBlocks = "";
            
            if (lowStockMeds.length === 0) {
                answerText = "All medicines currently have healthy stock levels above minimum alert thresholds.";
                dataBlocks = `
                    <div class="bg-surface border border-outline-variant rounded-xl p-4 md:col-span-3">
                        <p class="text-body-sm text-on-surface font-semibold">Stock Health: 100%</p>
                        <p class="text-xs text-on-surface-variant mt-1">No pending item purchase orders are required at this time.</p>
                    </div>
                `;
            } else {
                answerText = `I recommend ordering replenishment stock for <strong class="text-primary">${lowStockMeds.length} items</strong> today to prevent near-term stockout events:`;
                
                const displayMeds = lowStockMeds.slice(0, 2);
                displayMeds.forEach(med => {
                    dataBlocks += `
                        <div class="bg-surface border border-outline-variant rounded-xl p-4">
                            <div class="flex items-center gap-1.5 mb-1.5 text-error">
                                <span class="material-symbols-outlined text-sm">warning</span>
                                <h5 class="text-body-sm font-bold text-primary truncate">${med.name}</h5>
                            </div>
                            <p class="text-xs text-on-surface-variant">Stock level: <span class="font-bold text-primary font-data-mono">${med.currentStock} / ${med.minimumStock}</span></p>
                            <p class="text-xs font-semibold text-secondary mt-1">Reorder Recommendation: +${med.minimumStock * 2} Units</p>
                        </div>
                    `;
                });

                dataBlocks += `
                    <div class="bg-[#0c9488]/10 border border-[#0c9488]/30 rounded-xl p-4">
                        <div class="flex items-center gap-2 mb-1.5 text-on-tertiary-container">
                            <span class="material-symbols-outlined text-sm">check_circle</span>
                            <h4 class="text-xs font-bold uppercase tracking-wider">ACTION</h4>
                        </div>
                        <p class="text-xs text-on-surface mb-3">Replenish order sheets automatically based on suppliers.</p>
                        <button class="w-full bg-[#0F172A] text-white text-[11px] font-bold py-1.5 rounded-md hover:bg-slate-800 transition-colors" onclick="location.href='inventory.html'">
                            Draft Order POs
                        </button>
                    </div>
                `;
            }

            return `
                <p class="text-body-md text-on-surface leading-relaxed">${answerText}</p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    ${dataBlocks}
                </div>
            `;
        }

        // 2. High-velocity
        if (q.includes("fast") || q.includes("selling") || q.includes("popular")) {
            const productStats = {};
            sales.forEach(sale => {
                sale.items.forEach(item => {
                    if (!productStats[item.name]) {
                        productStats[item.name] = 0;
                    }
                    productStats[item.name] += item.quantity;
                });
            });

            const sorted = Object.entries(productStats).sort((a, b) => b[1] - a[1]).slice(0, 3);
            
            let listItems = "";
            if (sorted.length === 0) {
                listItems = `<li class="text-xs text-on-surface-variant">No units checked out yet today.</li>`;
            } else {
                sorted.forEach(([name, qty], idx) => {
                    listItems += `
                        <li class="flex justify-between text-xs py-1 border-b border-outline-variant/20 last:border-0">
                            <span class="font-medium text-primary">${idx + 1}. ${name}</span>
                            <span class="font-semibold text-secondary font-data-mono">${qty} units sold</span>
                        </li>
                    `;
                });
            }

            return `
                <p class="text-body-md text-on-surface leading-relaxed">Based on transaction records, here are your top fast-moving medicines:</p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="bg-white border border-outline-variant rounded-xl p-4 md:col-span-2">
                        <h5 class="text-xs font-label-caps text-on-surface-variant mb-2">TOP HIGH-VELOCITY MEDICINES</h5>
                        <ul class="space-y-1">
                            ${listItems}
                        </ul>
                    </div>
                    <div class="bg-[#0c9488]/10 border border-[#0c9488]/30 rounded-xl p-4 flex flex-col justify-between">
                        <div>
                            <h5 class="text-xs font-bold text-on-tertiary-container uppercase tracking-wider mb-1">INSIGHT</h5>
                            <p class="text-xs text-on-surface font-medium">Demand is concentrated in standard Analgesics and Antibiotics categories. Ensure stock buffer limits match this velocity.</p>
                        </div>
                        <button class="w-full bg-[#0F172A] text-white text-[11px] font-bold py-1.5 rounded-md mt-3 hover:bg-slate-800" onclick="location.href='analytics.html'">
                            View Categories Analysis
                        </button>
                    </div>
                </div>
            `;
        }

        // 3. Expirations
        if (q.includes("expiry") || q.includes("expire") || q.includes("impending")) {
            const expired = [];
            const nearExpiry = [];

            medicines.forEach(m => {
                const expDate = new Date(m.expiryDate);
                const diffTime = expDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays <= 0) {
                    expired.push(m);
                } else if (diffDays <= settings.expiryWarningDays) {
                    nearExpiry.push(m);
                }
            });

            const answer = `There are currently <strong class="text-error">${expired.length} expired items</strong> and <strong class="text-[#D97706]">${nearExpiry.length} items</strong> approaching expiry:`;
            
            let cards = "";
            if (expired.length > 0) {
                cards += `
                    <div class="bg-error-container/10 border border-error/20 rounded-xl p-4">
                        <h5 class="text-xs font-bold text-error uppercase mb-1">EXPIRED</h5>
                        <p class="text-body-sm text-primary font-semibold truncate">${expired[0].name}</p>
                        <p class="text-xs text-on-surface-variant mt-1">Batch #${expired[0].batchNumber} • ${expired[0].currentStock} units at risk.</p>
                    </div>
                `;
            }
            if (nearExpiry.length > 0) {
                cards += `
                    <div class="bg-[#FEF3C7]/40 border border-[#FDE68A]/60 rounded-xl p-4">
                        <h5 class="text-xs font-bold text-[#D97706] uppercase mb-1">EXPIRING SOON</h5>
                        <p class="text-body-sm text-primary font-semibold truncate">${nearExpiry[0].name}</p>
                        <p class="text-xs text-on-surface-variant mt-1">Batch #${nearExpiry[0].batchNumber} • ${nearExpiry[0].currentStock} units.</p>
                    </div>
                `;
            }

            cards += `
                <div class="bg-[#0c9488]/10 border border-[#0c9488]/30 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                        <h5 class="text-xs font-bold text-on-tertiary-container uppercase tracking-wider mb-1">RECOMMENDATION</h5>
                        <p class="text-xs text-on-surface">Expedite clearing near-expiry items via discounts or return expired batches to suppliers.</p>
                    </div>
                    <button class="w-full bg-[#0F172A] text-white text-[11px] font-bold py-1.5 rounded-md hover:bg-slate-800 transition-colors mt-3" onclick="location.href='expiry.html'">
                        Open Expiry Panel
                    </button>
                </div>
            `;

            return `
                <p class="text-body-md text-on-surface leading-relaxed">${answer}</p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    ${cards}
                </div>
            `;
        }

        // 4. Sales dips
        if (q.includes("decrease") || q.includes("drop") || q.includes("fall")) {
            return `
                <p class="text-body-md text-on-surface leading-relaxed">
                    Sales overall remain stable, but minor dips in specific cardiovascular categories are attributed to stockout events:
                </p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="bg-surface border border-outline-variant rounded-xl p-4">
                        <h5 class="text-xs font-label-caps text-on-surface-variant mb-1">STOCKOUT DETAILS</h5>
                        <p class="text-body-sm font-semibold text-primary">Lisinopril 10mg</p>
                        <p class="text-xs text-on-surface-variant">Out of stock since 2026-08-01. Average monthly demand: 980 units.</p>
                    </div>
                    <div class="bg-surface border border-outline-variant rounded-xl p-4">
                        <h5 class="text-xs font-label-caps text-on-surface-variant mb-1">REVENUE IMPACT</h5>
                        <p class="text-body-sm font-semibold text-error">Estimated -₹4,200 loss</p>
                        <p class="text-xs text-on-surface-variant">Stockouts direct impact on weekly revenue potential.</p>
                    </div>
                    <div class="bg-[#0c9488]/10 border border-[#0c9488]/30 rounded-xl p-4">
                        <h5 class="text-xs font-bold text-on-tertiary-container uppercase tracking-wider mb-1">RECOMMENDATION</h5>
                        <p class="text-xs text-on-surface mb-3">Re-order Lisinopril from Lifeline Distributors immediately.</p>
                        <button class="w-full bg-[#0F172A] text-white text-[11px] font-bold py-1.5 rounded-md hover:bg-slate-800 transition-colors" onclick="location.href='inventory.html'">
                            Reorder Stock
                        </button>
                    </div>
                </div>
            `;
        }

        // Default response
        const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
        const lowStockCount = medicines.filter(m => m.currentStock <= m.minimumStock).length;
        return `
            <p class="text-body-md text-on-surface leading-relaxed">
                I've analyzed your current inventory and transaction logs. Here is a quick performance report:
            </p>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="bg-surface border border-outline-variant rounded-xl p-4">
                    <h5 class="text-xs font-label-caps text-on-surface-variant mb-1">TOTAL REVENUE (30D)</h5>
                    <p class="text-headline-md font-bold text-primary font-data-mono">₹${totalRevenue.toLocaleString('en-IN')}</p>
                    <p class="text-xs text-on-surface-variant">Across ${sales.length} transactions.</p>
                </div>
                <div class="bg-surface border border-outline-variant rounded-xl p-4">
                    <h5 class="text-xs font-label-caps text-on-surface-variant mb-1">INVENTORY HEALTH</h5>
                    <p class="text-headline-md font-bold text-[#F59E0B] font-data-mono">${lowStockCount} Items Low</p>
                    <p class="text-xs text-on-surface-variant">Requires purchase draft verification.</p>
                </div>
                <div class="bg-[#0c9488]/10 border border-[#0c9488]/30 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                        <h5 class="text-xs font-bold text-on-tertiary-container uppercase tracking-wider mb-1">ACTION</h5>
                        <p class="text-xs text-on-surface font-medium">Go to the POS terminal to process customer prescriptions and generate new sales.</p>
                    </div>
                    <button class="w-full bg-[#0F172A] text-white text-[11px] font-bold py-1.5 rounded-md hover:bg-slate-800 mt-2" onclick="location.href='billing.html'">
                        Open POS Billing
                    </button>
                </div>
            </div>
        `;
    }

    function escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Export endpoints
    namespace.askSuggestion = askSuggestion;
    namespace.handleKeydown = handleKeydown;
    namespace.sendMessage = sendMessage;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.AiAnalyst = window.PharmaLens.AiAnalyst || {});
