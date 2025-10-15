// Элементы DOM
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const locationBtn = document.getElementById('locationBtn');
const status = document.getElementById('status');

// Переменная для WebSocket
let socket;

// Функция для добавления сообщения в чат
function addMessage(text, type = 'user') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;

    const time = new Date().toLocaleTimeString();

    if (type === 'geolocation') {
        messageDiv.innerHTML = `
            <div>📍 <a href="${text}" target="_blank">Моя геолокация</a></div>
            <div class="message-time">${time}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div>${text}</div>
            <div class="message-time">${time}</div>
        `;
    }

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Функция для добавления системного сообщения
function addSystemMessage(text) {
    const systemDiv = document.createElement('div');
    systemDiv.className = 'system-message';
    systemDiv.textContent = text;
    chatMessages.appendChild(systemDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Функция для получения геолокации
function getGeolocation() {
    if (!navigator.geolocation) {
        addSystemMessage('Геолокация не поддерживается вашим браузером');
        return;
    }

    locationBtn.disabled = true;
    locationBtn.textContent = '📍 Определяем...';

    navigator.geolocation.getCurrentPosition(
        // Success callback
        (position) => {
            const { latitude, longitude } = position.coords;

            // Создаем ссылку на OpenStreetMap
            const mapUrl = `https://www.openstreetmap.org/#map=15/${latitude}/${longitude}`;

            // Показываем сообщение в чате
            addMessage(mapUrl, 'geolocation');

            locationBtn.disabled = false;
            locationBtn.textContent = '📍 Геолокация';
        },
        // Error callback
        (error) => {
            let errorMessage = 'Не удалось определить местоположение';

            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = 'Доступ к геолокации запрещен';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = 'Информация о местоположении недоступна';
                    break;
                case error.TIMEOUT:
                    errorMessage = 'Время ожидания геолокации истекло';
                    break;
            }

            addSystemMessage(`Ошибка: ${errorMessage}`);
            locationBtn.disabled = false;
            locationBtn.textContent = '📍 Геолокация';
        }
    );
}

// Функция имитации WebSocket
function initMockWebSocket() {
    addSystemMessage('🔧 Используется тестовый режим (WebSocket недоступен)');

    // Включаем интерфейс
    status.textContent = '✅ Подключено (тестовый режим)';
    status.className = 'status connected';
    messageInput.disabled = false;
    sendBtn.disabled = false;

    // Возвращаем объект с методами WebSocket
    return {
        readyState: 1, // OPEN
        send: function(message) {
            // Имитируем эхо-сервер - отвечаем тем же сообщением
            setTimeout(() => {
                addMessage(message, 'server');
            }, 500);
        }
    };
}

// Инициализация WebSocket
function initWebSocket() {
    try {
        socket = new WebSocket('wss://echo-ws-service.herokuapp.com');

        socket.addEventListener('open', (event) => {
            status.textContent = '✅ Подключено';
            status.className = 'status connected';
            messageInput.disabled = false;
            sendBtn.disabled = false;

            addSystemMessage('✅ Подключение к серверу установлено');
        });

        socket.addEventListener('message', (event) => {
            try {
                const data = JSON.parse(event.data);

                // Игнорируем ответы на сообщения с геолокацией
                if (data.type === 'geolocation') {
                    return;
                }
            } catch (e) {
                // Если это обычное текстовое сообщение (эхо)
                addMessage(event.data, 'server');
            }
        });

        socket.addEventListener('close', (event) => {
            status.textContent = '❌ Отключено';
            status.className = 'status disconnected';
            messageInput.disabled = true;
            sendBtn.disabled = true;

            addSystemMessage('❌ Соединение с сервером потеряно');

            // Переключаемся на тестовый режим
            setTimeout(() => {
                socket = initMockWebSocket();
            }, 2000);
        });

        socket.addEventListener('error', (event) => {
            console.error('WebSocket error:', event);

            // Сразу переключаемся на тестовый режим при ошибке
            socket = initMockWebSocket();
        });

    } catch (error) {
        console.error('Failed to create WebSocket:', error);
        // Если не удалось создать WebSocket, используем имитацию
        socket = initMockWebSocket();
    }
}

// Обработчики UI событий
sendBtn.addEventListener('click', () => {
    const message = messageInput.value.trim();

    if (message && socket && socket.readyState === 1) { // OPEN
        // Отправляем сообщение
        socket.send(message);

        // Показываем сообщение в чате
        addMessage(message, 'user');

        // Очищаем input
        messageInput.value = '';
    }
});

messageInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        sendBtn.click();
    }
});

locationBtn.addEventListener('click', getGeolocation);

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    initWebSocket();
});