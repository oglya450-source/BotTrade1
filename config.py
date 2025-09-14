import json
import logging
from telegram import Update
from telegram.ext import CallbackContext, MessageHandler, filters
import sqlite3
from datetime import datetime

logger = logging.getLogger(__name__)

class MiniAppManager:
    def __init__(self, bot_token: str):
        self.bot_token = bot_token
    
    async def handle_webapp_data(self, update: Update, context: CallbackContext):
        """Обработка данных из Web App"""
        try:
            if not update.message or not update.message.web_app_data:
                return
                
            data = json.loads(update.message.web_app_data.data)
            user_id = update.effective_user.id
            action_type = data.get('type')
            
            logger.info(f"WebApp data from user {user_id}: {action_type}")
            
            if action_type == 'get_user_data':
                await self.send_user_data(user_id, update)
            elif action_type == 'execute_trade':
                await self.process_trade(user_id, data, update)
                
        except Exception as e:
            logger.error(f"WebApp data error: {e}")
            await update.message.reply_text("❌ Ошибка обработки запроса")

    async def send_user_data(self, user_id: int, update: Update):
        """Отправка данных пользователя"""
        try:
            # Get user data from database
            user_data = await self.get_user_data_from_db(user_id)
            
            # Prepare response for WebApp
            response = {
                'type': 'user_data',
                'data': user_data
            }
            
            # Send back to WebApp
            await update.message.reply_text(
                f"✅ Данные отправлены в WebApp\n"
                f"Баланс: ${user_data['balance']:,.2f}",
                parse_mode='Markdown'
            )
            
        except Exception as e:
            logger.error(f"Error sending user data: {e}")
            await update.message.reply_text("❌ Ошибка получения данных")

    async def process_trade(self, user_id: int, data: dict, update: Update):
        """Обработка торговой операции"""
        try:
            side = data.get('side')
            symbol = data.get('symbol')
            amount = data.get('amount')
            
            logger.info(f"Trade: {user_id} {side} {amount} {symbol}")
            
            # Here would be your actual trade logic
            # For now, simulate successful trade
            
            trade_result = {
                'type': 'trade_result',
                'message': f"✅ {side.upper()} {amount} {symbol} выполнено!",
                'success': True
            }
            
            await update.message.reply_text(
                f"🎯 *Сделка выполнена!*\n\n"
                f"• Действие: {side.upper()}\n"
                f"• Символ: {symbol}\n"
                f"• Количество: {amount}\n"
                f"• Пользователь: {user_id}",
                parse_mode='Markdown'
            )
            
        except Exception as e:
            logger.error(f"Trade error: {e}")
            error_response = {
                'type': 'error',
                'message': '❌ Ошибка выполнения сделки'
            }
            await update.message.reply_text("❌ Ошибка выполнения сделки")

    async def get_user_data_from_db(self, user_id: int) -> dict:
        """Получение данных пользователя из базы"""
        try:
            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            
            # Get user info
            cursor.execute(
                "SELECT username, first_name, last_name FROM users WHERE user_id = ?",
                (user_id,)
            )
            user_info = cursor.fetchone()
            
            # Simulate balance and portfolio data
            user_data = {
                'balance': 8743.21,
                'assets': [
                    {'symbol': 'BTC', 'amount': 0.087, 'value': 5743.21},
                    {'symbol': 'ETH', 'amount': 3.2, 'value': 11200.00},
                    {'symbol': 'USDT', 'amount': 1800.00, 'value': 1800.00}
                ],
                'trades': [
                    {'type': 'buy', 'symbol': 'BTC', 'amount': 0.002, 'value': 104.00, 'time': '14:30'},
                    {'type': 'sell', 'symbol': 'ETH', 'amount': 0.5, 'value': 1750.00, 'time': '12:45'}
                ],
                'username': user_info[0] if user_info else 'Unknown',
                'first_name': user_info[1] if user_info else 'User'
            }
            
            conn.close()
            return user_data
            
        except Exception as e:
            logger.error(f"Database error: {e}")
            # Return demo data if DB is unavailable
            return {
                'balance': 5247.89,
                'assets': [
                    {'symbol': 'BTC', 'amount': 0.1254, 'value': 8245.67},
                    {'symbol': 'ETH', 'amount': 5.21, 'value': 18542.10},
                    {'symbol': 'USDT', 'amount': 1245.75, 'value': 1245.75}
                ],
                'trades': [],
                'username': 'Demo',
                'first_name': 'User'
            }

def setup_mini_app_handlers(application):
    """Настройка обработчиков Mini App"""
    try:
        mini_app_manager = MiniAppManager(application.bot.token)
        
        # Add WebApp data handler
        application.add_handler(
            MessageHandler(filters.StatusUpdate.WEB_APP_DATA, mini_app_manager.handle_webapp_data)
        )
        
        logger.info("✅ Mini App handlers setup complete")
        
    except Exception as e:
        logger.error(f"Failed to setup Mini App handlers: {e}")