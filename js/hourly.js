const API_KEY = "1805a0812760a3a48b0e32d976e57eb1";
const API_BASE_URL = "https://api.openweathermap.org/data/2.5";

const state = {
    currentCity: null,
    currentWeather: null,
    hourlyForecast: [],
    isLoading: false
};

const elements = {
    changeCityForm: document.getElementById('changeCityForm'),
    cityInputHourly: document.getElementById('cityInputHourly'),
    validationErrorHourly: document.getElementById('validationErrorHourly'),
    loadingIndicator: document.getElementById('loadingIndicator'),
    errorMessage: document.getElementById('errorMessage'),
    emptyState: document.getElementById('emptyState'),
    currentWeather: document.getElementById('currentWeather'),
    hourlySection: document.getElementById('hourlySection'),
    hourlyContainer: document.getElementById('hourlyContainer')
};

const validateCityName = (cityName) => {
    if (!cityName || typeof cityName !== 'string') {
        return false;
    }
    const cityNameRegex = /^[a-zA-ZÀ-ÿ\s\-]+$/;
    return cityNameRegex.test(cityName.trim());
};

const showValidationError = (message) => {
    elements.validationErrorHourly.textContent = message;
    elements.validationErrorHourly.classList.add('show');
};

const hideValidationError = () => {
    elements.validationErrorHourly.textContent = '';
    elements.validationErrorHourly.classList.remove('show');
};

const showError = (message) => {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.add('show');
    setTimeout(() => {
        elements.errorMessage.classList.remove('show');
    }, 5000);
};

const hideError = () => {
    elements.errorMessage.classList.remove('show');
};

const setLoading = (isLoading) => {
    state.isLoading = isLoading;
    if (isLoading) {
        elements.loadingIndicator.classList.add('show');
        elements.emptyState.style.display = 'none';
        elements.currentWeather.style.display = 'none';
        elements.hourlySection.style.display = 'none';
        hideError();
    } else {
        elements.loadingIndicator.classList.remove('show');
    }
};

const formatTimeFromDtTxt = (dtTxt) => {
    const date = new Date(dtTxt);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true
    });
};

const formatDateTime = (dtTxt) => {
    const date = new Date(dtTxt);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const isToday = date.toDateString() === today.toDateString();
    const isTomorrow = date.toDateString() === tomorrow.toDateString();
    
    let dateStr = '';
    if (isToday) {
        dateStr = 'Today';
    } else if (isTomorrow) {
        dateStr = 'Tomorrow';
    } else {
        dateStr = date.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
    }
    
    const timeStr = date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true
    });
    
    return `${dateStr}, ${timeStr}`;
};

const formatTime = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
};

const getCityFromUrlOrStorage = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const cityFromUrl = urlParams.get('city');
    
    if (cityFromUrl && cityFromUrl.trim()) {
        return cityFromUrl.trim();
    }
    
    try {
        const cityFromStorage = localStorage.getItem('lastCity');
        if (cityFromStorage && cityFromStorage.trim()) {
            return cityFromStorage.trim();
        }
    } catch (error) {
        console.error('Error reading from localStorage:', error);
    }
    
    return null;
};

const saveCity = (city) => {
    try {
        localStorage.setItem('lastCity', city);
    } catch (error) {
        console.error('Error saving city:', error);
    }
};

const updateUrl = (city) => {
    const encodedCity = encodeURIComponent(city);
    const newUrl = `${window.location.pathname}?city=${encodedCity}`;
    window.history.replaceState({ city }, '', newUrl);
};

const validateAPIKey = () => {
    if (!API_KEY || API_KEY === "YOUR_OPENWEATHERMAP_KEY" || API_KEY.trim() === "") {
        return false;
    }
    return true;
};

const fetchCurrentWeather = async (city) => {
    if (!validateAPIKey()) {
        throw new Error('API key not configured. Please add your OpenWeatherMap API key in js/hourly.js (line 9). Get a free key at https://openweathermap.org/api');
    }
    
    try {
        const url = `${API_BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            let errorMessage = 'Failed to fetch weather data';
            try {
                const errorData = await response.json();
                if (errorData.message) {
                    errorMessage = errorData.message;
                }
            } catch (e) {
            }
            
            if (response.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (response.status === 401) {
                throw new Error('Invalid API key. Please check your OpenWeatherMap API key in js/hourly.js. Make sure it\'s correct and activated.');
            } else if (response.status === 429) {
                throw new Error('API rate limit exceeded. Please try again later.');
            } else {
                throw new Error(`Failed to fetch weather data: ${errorMessage} (Status: ${response.status})`);
            }
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        if (error.message.includes('fetch') || error.message.includes('NetworkError')) {
            throw new Error('Network error. Please check your internet connection.');
        }
        throw error;
    }
};

const fetchForecast = async (city) => {
    if (!validateAPIKey()) {
        throw new Error('API key not configured. Please add your OpenWeatherMap API key in js/hourly.js (line 9). Get a free key at https://openweathermap.org/api');
    }
    
    try {
        const url = `${API_BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            let errorMessage = 'Failed to fetch forecast data';
            try {
                const errorData = await response.json();
                if (errorData.message) {
                    errorMessage = errorData.message;
                }
            } catch (e) {
            }
            
            if (response.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (response.status === 401) {
                throw new Error('Invalid API key. Please check your OpenWeatherMap API key in js/hourly.js. Make sure it\'s correct and activated.');
            } else if (response.status === 429) {
                throw new Error('API rate limit exceeded. Please try again later.');
            } else {
                throw new Error(`Failed to fetch forecast data: ${errorMessage} (Status: ${response.status})`);
            }
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        if (error.message.includes('fetch') || error.message.includes('NetworkError')) {
            throw new Error('Network error. Please check your internet connection.');
        }
        throw error;
    }
};

const getNext24Hours = (forecastData) => {
    if (!forecastData || !forecastData.list || !Array.isArray(forecastData.list)) {
        return [];
    }
    return forecastData.list.slice(0, 8);
};

const renderCurrentWeather = (data) => {
    if (!data) return;
    
    const cityName = data.name;
    const country = data.sys.country;
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;
    const description = data.weather[0].description;
    const icon = data.weather[0].icon;
    const updated = data.dt;
    
    const weatherHTML = `
        <div class="current-weather__header">
            <div class="current-weather__location">
                <h2 class="current-weather__city">${cityName}</h2>
                <p class="current-weather__country">${country}</p>
            </div>
        </div>
        <div class="current-weather__main">
            <img 
                src="https://openweathermap.org/img/wn/${icon}@2x.png" 
                alt="${description}" 
                class="current-weather__icon"
            >
            <div>
                <div class="current-weather__temp">${temp}°C</div>
                <div class="current-weather__description">${description}</div>
            </div>
        </div>
        <div class="current-weather__details">
            <div class="current-weather__detail">
                <span class="current-weather__detail-label">Feels Like</span>
                <span class="current-weather__detail-value">${feelsLike}°C</span>
            </div>
            <div class="current-weather__detail">
                <span class="current-weather__detail-label">Humidity</span>
                <span class="current-weather__detail-value">${humidity}%</span>
            </div>
            <div class="current-weather__detail">
                <span class="current-weather__detail-label">Wind Speed</span>
                <span class="current-weather__detail-value">${windSpeed} m/s</span>
            </div>
            <div class="current-weather__detail">
                <span class="current-weather__detail-label">Pressure</span>
                <span class="current-weather__detail-value">${data.main.pressure} hPa</span>
            </div>
        </div>
        <div class="current-weather__updated">
            Last updated: ${formatTime(updated)}
        </div>
    `;
    
    elements.currentWeather.innerHTML = weatherHTML;
    elements.currentWeather.style.display = 'block';
};

const renderHourlyForecast = (items) => {
    if (!items || items.length === 0) {
        elements.hourlyContainer.innerHTML = '<p class="empty-message">No hourly forecast data available</p>';
        elements.hourlySection.style.display = 'block';
        return;
    }
    
    const hourlyHTML = items.map((item) => {
        const time = formatTimeFromDtTxt(item.dt_txt);
        const dateTime = formatDateTime(item.dt_txt);
        const icon = item.weather[0].icon;
        const description = item.weather[0].description;
        const temp = Math.round(item.main.temp);
        const feelsLike = Math.round(item.main.feels_like);
        
        return `
            <div class="hourly-card">
                <div class="hourly-card__time">${time}</div>
                <div class="hourly-card__datetime">${dateTime}</div>
                <img 
                    src="https://openweathermap.org/img/wn/${icon}@2x.png" 
                    alt="${description}" 
                    class="hourly-card__icon"
                >
                <div class="hourly-card__temp">${temp}°C</div>
                <div class="hourly-card__feels-like">Feels like ${feelsLike}°C</div>
                <div class="hourly-card__description">${description}</div>
            </div>
        `;
    }).join('');
    
    elements.hourlyContainer.innerHTML = hourlyHTML;
    elements.hourlySection.style.display = 'block';
};

const loadWeather = async (city) => {
    if (!city || state.isLoading) return;
    
    const trimmedCity = city.trim();
    if (!trimmedCity) return;
    
    setLoading(true);
    hideError();
    hideValidationError();
    
    try {
        const [weatherData, forecastData] = await Promise.all([
            fetchCurrentWeather(trimmedCity),
            fetchForecast(trimmedCity)
        ]);
        
        state.currentCity = trimmedCity;
        state.currentWeather = weatherData;
        state.hourlyForecast = getNext24Hours(forecastData);
        
        renderCurrentWeather(weatherData);
        renderHourlyForecast(state.hourlyForecast);
        
        saveCity(trimmedCity);
        updateUrl(trimmedCity);
        elements.cityInputHourly.value = trimmedCity;
        elements.emptyState.style.display = 'none';
        
    } catch (error) {
        showError(error.message || 'An error occurred while fetching weather data.');
        elements.currentWeather.style.display = 'none';
        elements.hourlySection.style.display = 'none';
        elements.emptyState.style.display = 'block';
    } finally {
        setLoading(false);
    }
};

const handleChangeCitySubmit = (e) => {
    e.preventDefault();
    
    const cityName = elements.cityInputHourly.value.trim();
    
    if (!cityName) {
        showValidationError('Please enter a city name');
        return;
    }
    
    if (!validateCityName(cityName)) {
        showValidationError('City name can only contain letters, spaces, and hyphens');
        return;
    }
    
    hideValidationError();
    loadWeather(cityName);
};

const handleInputChange = () => {
    const cityName = elements.cityInputHourly.value.trim();
    
    if (cityName && !validateCityName(cityName)) {
        showValidationError('City name can only contain letters, spaces, and hyphens');
    } else {
        hideValidationError();
    }
};

const init = () => {
    if (!validateAPIKey()) {
        showError('⚠️ API key not configured! Please add your OpenWeatherMap API key in js/hourly.js (line 9). Get a free key at https://openweathermap.org/api');
    }
    
    const city = getCityFromUrlOrStorage();
    
    if (city) {
        elements.cityInputHourly.value = city;
        loadWeather(city);
    } else {
        elements.emptyState.style.display = 'block';
        elements.currentWeather.style.display = 'none';
        elements.hourlySection.style.display = 'none';
    }
    
    elements.changeCityForm.addEventListener('submit', handleChangeCitySubmit);
    elements.cityInputHourly.addEventListener('input', handleInputChange);
    
    elements.cityInputHourly.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            elements.changeCityForm.dispatchEvent(new Event('submit'));
        }
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
