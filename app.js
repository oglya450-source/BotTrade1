class TradingApp {
    constructor() {
        this.tg = window.Telegram.WebApp;
        this.init();
        this.bindEvents();
        this.loadUserData();
    }

    init() {
        this.tg.expand();
        this.tg.enableClosingConfirmation();
        this.tg.BackButton.show();
        this.tg.BackButton.onClick(this.closeApp);
        
        this.user = this.tg.initDataUnsafe.user;
        this.currentTab = 'dashboard';
        this.userData = null;
        
        console.log('User data:', this.user);
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Listen for data from bot
        this.tg.onEvent('webAppDataReceived', (data) => {
            this.handleBotData(data);
        });
    }

    async loadUserData() {
        this.showLoader('Загрузка данных...');
        
        try {
            // Request user data from bot
            const requestData = {
                type: 'get_user_data',
                user_id: this.user.id,
                timestamp: Date.now()
            };
            
            this.tg.sendData(JSON.stringify(requestData));
            
            // Wait for response (will be handled in handleBotData)
            setTimeout(() => {
                this.hideLoader();
            }, 3000);
            
        } catch (error) {
            console.error('Error loading user data:', error);
            this.showError('Ошибка загрузки данных');
            this.hideLoader();
        }
    }

    handleBotData(data) {
        try {
            const parsedData = JSON.parse(data);
            console.log('Data from bot:', parsedData);
            
            if (parsedData.type === 'user_data') {
                this.userData = parsedData.data;
                this.updateUI();
                this.hideLoader();
                this.showSuccess('Данные обновлены');
            }
            else if (parsedData.type === 'trade_result') {
                this.showSuccess(parsedData.message);
                this.loadUserData(); // Reload data after trade
            }
            else if (parsedData.type === 'error') {
                this.showError(parsedData.message);
            }
            
        } catch (error) {
            console.error('Error parsing bot data:', error);
        }
    }

    updateUI() {
        if (!this.userData) return;

        // Update user info
        if (this.user.photo_url) {
            document.getElementById('user-avatar').src = this.user.photo_url;
        }
        
        document.getElementById('user-name').textContent = 
            this.user.username ? `@${this.user.username}` : this.user.first_name;
        
        document.getElementById('user-balance').textContent = 
            `$${this.userData.balance.toLocaleString()}`;

        // Update balance
        document.getElementById('total-balance').textContent = 
            `$${this.userData.balance.toLocaleString()}`;

        // Update portfolio
        this.updatePortfolio();
        this.updateTradeHistory();
    }

    updatePortfolio() {
        const container = document.getElementById('portfolio-assets');
        if (!container || !this.userData.assets) return;

        container.innerHTML = this.userData.assets.map(asset => `
            <div class="asset-item">
                <span>${asset.symbol}</span>
                <span>${asset.amount}</span>
                <span>$${asset.value.toLocaleString()}</span>
            </div>
        `).join('');
    }

    updateTradeHistory() {
        const container = document.getElementById('trade-history');
        if (!container || !this.userData.trades) return;

        if (this.userData.trades.length === 0) {
            container.innerHTML = '<div class="trade-item">Нет сделок</div>';
            return;
        }

        container.innerHTML = this.userData.trades.map(trade => `
            <div class="trade-item ${trade.type}">
                <span>${trade.type.toUpperCase()} ${trade.symbol}</span>
                <span>${trade.amount}</span>
                <span>$${trade.value.toLocaleString()}</span>
            </div>
        `).join('');
    }

    async executeTrade(side) {
        const amount = document.getElementById('trade-amount').value;
        const symbol = document.getElementById('trade-symbol').value;
        
        if (!amount || amount <= 0) {
            this.showError('Введите корректную сумму');
            return;
        }

        this.showLoader('Отправка ордера...');

        try {
            const tradeData = {
                type: 'execute_trade',
                user_id: this.user.id,
                side: side,
                symbol: symbol,
                amount: parseFloat(amount),
                timestamp: Date.now()
            };

            this.tg.sendData(JSON.stringify(tradeData));
            
        } catch (error) {
            this.showError('Ошибка выполнения сделки');
            this.hideLoader();
        }
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        document.getElementById(tabName).classList.add('active');
        
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    }

    showLoader(message) {
        const loader = document.getElementById('loader');
        const loaderText = document.querySelector('.loader-text');
        
        loaderText.textContent = message;
        loader.style.display = 'flex';
    }

    hideLoader() {
        document.getElementById('loader').style.display = 'none';
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        const notificationText = document.querySelector('.notification-text');
        const notificationIcon = document.querySelector('.notification-icon');
        
        notification.className = `notification ${type}`;
        notificationText.textContent = message;
        notificationIcon.textContent = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
        
        notification.style.display = 'block';
        setTimeout(() => notification.classList.add('show'), 10);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.style.display = 'none', 300);
        }, 3000);
    }

    closeApp() {
        this.tg.close();
    }
}

// Global functions
function executeTrade(side) {
    if (window.tradingApp) {
        window.tradingApp.executeTrade(side);
    }
}

function setAmount(amount) {
    document.getElementById('trade-amount').value = amount;
}

function loadUserData() {
    if (window.tradingApp) {
        window.tradingApp.loadUserData();
    }
}

function closeApp() {
    if (window.tradingApp) {
        window.tradingApp.closeApp();
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (window.Telegram && window.Telegram.WebApp) {
        window.tradingApp = new TradingApp();
    } else {
        alert('Это приложение работает только в Telegram');
    }
});