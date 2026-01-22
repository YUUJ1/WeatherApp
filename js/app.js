const API_KEY = "1805a0812760a3a48b0e32d976e57eb1";
const API_BASE_URL = "https://api.openweathermap.org/data/2.5";
const MAX_RECENT_SEARCHES = 5;
const state = {
    currentCity: null,
    currentWeather: null,
    forecast: null,
    favorites: [],
    recentSearches: [],
    isLoading: false
};

const elements = {
    searchForm: document.getElementById('searchForm'),
    cityInput: document.getElementById('cityInput'),
    validationError: document.getElementById('validationError'),
    loadingIndicator: document.getElementById('loadingIndicator'),
    errorMessage: document.getElementById('errorMessage'),
    currentWeather: document.getElementById('currentWeather'),
    emptyState: document.getElementById('emptyState'),
    forecastSection: document.getElementById('forecastSection'),
    forecastContainer: document.getElementById('forecastContainer'),
    favoritesContainer: document.getElementById('favoritesContainer'),
    recentSearchesContainer: document.getElementById('recentSearchesContainer'),
    hourlyLink: document.getElementById('hourlyLink'),
    hourlyLinkContainer: document.getElementById('hourlyLinkContainer')
};

const validateCityName = (cityName) => {
    if (!cityName || typeof cityName !== 'string') {
        return false;
    }
    const cityNameRegex = /^[a-zA-ZÀ-ÿ\s\-]+$/;
    return cityNameRegex.test(cityName.trim());
};

const showValidationError = (message) => {
    elements.validationError.textContent = message;
    elements.validationError.classList.add('show');
};

const hideValidationError = () => {
    elements.validationError.textContent = '';
    elements.validationError.classList.remove('show');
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

const showLoading = () => {
    state.isLoading = true;
    elements.loadingIndicator.classList.add('show');
    hideError();
};

const hideLoading = () => {
    state.isLoading = false;
    elements.loadingIndicator.classList.remove('show');
};

const formatDate = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
    });
};

const formatTime = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
};

const kelvinToCelsius = (kelvin) => {
    return Math.round(kelvin - 273.15);
};

const validateAPIKey = () => {
    if (!API_KEY || API_KEY === "YOUR_OPENWEATHERMAP_KEY" || API_KEY.trim() === "") {
        return false;
    }
    return true;
};

const fetchCurrentWeather = async (city) => {
    if (!validateAPIKey()) {
        throw new Error('API key not configured. Please add your OpenWeatherMap API key in js/app.js (line 9). Get a free key at https://openweathermap.org/api');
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
                throw new Error('Invalid API key. Please check your OpenWeatherMap API key in js/app.js. Make sure it\'s correct and activated.');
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
        throw new Error('API key not configured. Please add your OpenWeatherMap API key in js/app.js (line 9). Get a free key at https://openweathermap.org/api');
    }
    
    try {
        const url = `${API_BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            // Try to get error details from response
            let errorMessage = 'Failed to fetch forecast data';
            try {
                const errorData = await response.json();
                if (errorData.message) {
                    errorMessage = errorData.message;
                }
            } catch (e) {
                // If we can't parse error, use status-based messages
            }
            
            if (response.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (response.status === 401) {
                throw new Error('Invalid API key. Please check your OpenWeatherMap API key in js/app.js. Make sure it\'s correct and activated.');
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

const saveFavorites = () => {
    try {
        localStorage.setItem('weatherAppFavorites', JSON.stringify(state.favorites));
    } catch (error) {
        console.error('Error saving favorites:', error);
    }
};

const loadFavorites = () => {
    try {
        const stored = localStorage.getItem('weatherAppFavorites');
        if (stored) {
            state.favorites = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error loading favorites:', error);
        state.favorites = [];
    }
};

const saveRecentSearches = () => {
    try {
        localStorage.setItem('weatherAppRecentSearches', JSON.stringify(state.recentSearches));
    } catch (error) {
        console.error('Error saving recent searches:', error);
    }
};

const loadRecentSearches = () => {
    try {
        const stored = localStorage.getItem('weatherAppRecentSearches');
        if (stored) {
            state.recentSearches = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error loading recent searches:', error);
        state.recentSearches = [];
    }
};

const saveLastSearchedCity = (city) => {
    try {
        localStorage.setItem('weatherAppLastCity', city);
        localStorage.setItem('lastCity', city);
    } catch (error) {
        console.error('Error saving last city:', error);
    }
};

const updateHourlyLink = (city) => {
    if (elements.hourlyLink && city) {
        const encodedCity = encodeURIComponent(city);
        elements.hourlyLink.href = `hourly.html?city=${encodedCity}`;
        elements.hourlyLinkContainer.style.display = 'block';
    }
};

const loadLastSearchedCity = () => {
    try {
        return localStorage.getItem('weatherAppLastCity');
    } catch (error) {
        console.error('Error loading last city:', error);
        return null;
    }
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
    
    const isFavorite = state.favorites.includes(cityName);
    
    const weatherHTML = `
        <div class="current-weather__header">
            <div class="current-weather__location">
                <h2 class="current-weather__city">${cityName}</h2>
                <p class="current-weather__country">${country}</p>
            </div>
            <button 
                class="current-weather__favorite-btn ${isFavorite ? 'active' : ''}" 
                id="favoriteBtn"
                aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}"
            >
                ${isFavorite ? '★ Favorited' : '☆ Add to Favorites'}
            </button>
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
    elements.currentWeather.classList.add('show');
    elements.emptyState.style.display = 'none';
    
    updateHourlyLink(cityName);
    
    const favoriteBtn = document.getElementById('favoriteBtn');
    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', handleToggleFavorite);
    }
};

const renderForecast = (data) => {
    if (!data || !data.list) return;
    
    const dailyForecasts = [];
    const processedDates = new Set();
    
    data.list.forEach((item) => {
        const date = new Date(item.dt * 1000).toDateString();
        const hour = new Date(item.dt * 1000).getHours();
        if (!processedDates.has(date) && hour >= 11 && hour <= 14) {
            processedDates.add(date);
            dailyForecasts.push(item);
        }
    });
    
    if (dailyForecasts.length < 5) {
        const uniqueDays = [];
        const seenDates = new Set();
        data.list.forEach((item) => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!seenDates.has(date) && uniqueDays.length < 5) {
                seenDates.add(date);
                uniqueDays.push(item);
            }
        });
        dailyForecasts.length = 0;
        dailyForecasts.push(...uniqueDays);
    }
    
    const forecastToShow = dailyForecasts.slice(0, 5);
    
    const forecastHTML = forecastToShow.map((item) => {
        const date = formatDate(item.dt);
        const icon = item.weather[0].icon;
        const description = item.weather[0].description;
        const minTemp = Math.round(item.main.temp_min);
        const maxTemp = Math.round(item.main.temp_max);
        
        return `
            <div class="forecast-card">
                <div class="forecast-card__date">${date}</div>
                <img 
                    src="https://openweathermap.org/img/wn/${icon}@2x.png" 
                    alt="${description}" 
                    class="forecast-card__icon"
                >
                <div class="forecast-card__description">${description}</div>
                <div class="forecast-card__temps">
                    <span class="forecast-card__temp">${maxTemp}°C</span>
                    <span class="forecast-card__temp forecast-card__temp--min">${minTemp}°C</span>
                </div>
            </div>
        `;
    }).join('');
    
    elements.forecastContainer.innerHTML = forecastHTML;
    elements.forecastSection.classList.add('show');
};

const renderFavorites = () => {
    if (state.favorites.length === 0) {
        elements.favoritesContainer.innerHTML = '<p class="empty-message">No favorite cities yet</p>';
        return;
    }
    
    const favoritesHTML = state.favorites.map((city) => {
        return `
            <div class="favorite-item" data-city="${city}">
                <span class="favorite-item__name">${city}</span>
                <button 
                    class="favorite-item__remove" 
                    data-city="${city}"
                    aria-label="Remove ${city} from favorites"
                >
                    Remove
                </button>
            </div>
        `;
    }).join('');
    
    elements.favoritesContainer.innerHTML = favoritesHTML;
    
    elements.favoritesContainer.querySelectorAll('.favorite-item').forEach((item) => {
        const city = item.dataset.city;
        const nameSpan = item.querySelector('.favorite-item__name');
        const removeBtn = item.querySelector('.favorite-item__remove');
        
        nameSpan.addEventListener('click', () => searchWeather(city));
        nameSpan.style.cursor = 'pointer';
        
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeFavorite(city);
        });
    });
};

const renderRecentSearches = () => {
    if (state.recentSearches.length === 0) {
        elements.recentSearchesContainer.innerHTML = '<p class="empty-message">No recent searches</p>';
        return;
    }
    
    const recentToShow = state.recentSearches.slice().reverse().slice(0, MAX_RECENT_SEARCHES);
    
    const recentHTML = recentToShow.map((city) => {
        return `
            <div class="recent-item" data-city="${city}">
                <span class="recent-item__name">${city}</span>
            </div>
        `;
    }).join('');
    
    elements.recentSearchesContainer.innerHTML = recentHTML;
    
    elements.recentSearchesContainer.querySelectorAll('.recent-item').forEach((item) => {
        const city = item.dataset.city;
        item.addEventListener('click', () => searchWeather(city));
    });
};

const addFavorite = (city) => {
    if (!state.favorites.includes(city)) {
        state.favorites.push(city);
        saveFavorites();
        renderFavorites();
        updateFavoriteButton();
    }
};

const removeFavorite = (city) => {
    state.favorites = state.favorites.filter((fav) => fav !== city);
    saveFavorites();
    renderFavorites();
    updateFavoriteButton();
};

const handleToggleFavorite = () => {
    if (!state.currentCity) return;
    
    const isFavorite = state.favorites.includes(state.currentCity);
    isFavorite ? removeFavorite(state.currentCity) : addFavorite(state.currentCity);
};

const updateFavoriteButton = () => {
    const favoriteBtn = document.getElementById('favoriteBtn');
    if (!favoriteBtn || !state.currentCity) return;
    
    const isFavorite = state.favorites.includes(state.currentCity);
    favoriteBtn.textContent = isFavorite ? '★ Favorited' : '☆ Add to Favorites';
    favoriteBtn.classList.toggle('active', isFavorite);
    favoriteBtn.setAttribute('aria-label', isFavorite ? 'Remove from favorites' : 'Add to favorites');
};

const addRecentSearch = (city) => {
    state.recentSearches = state.recentSearches.filter((search) => search !== city);
    state.recentSearches.push(city);
    if (state.recentSearches.length > MAX_RECENT_SEARCHES) {
        state.recentSearches = state.recentSearches.slice(-MAX_RECENT_SEARCHES);
    }
    saveRecentSearches();
    renderRecentSearches();
};

const searchWeather = async (city) => {
    if (!city || state.isLoading) return;
    
    const trimmedCity = city.trim();
    if (!trimmedCity) return;
    
    showLoading();
    hideError();
    hideValidationError();
    
    try {
        const [weatherData, forecastData] = await Promise.all([
            fetchCurrentWeather(trimmedCity),
            fetchForecast(trimmedCity)
        ]);
        
        state.currentCity = trimmedCity;
        state.currentWeather = weatherData;
        state.forecast = forecastData;
        
        renderCurrentWeather(weatherData);
        renderForecast(forecastData);
        
        addRecentSearch(trimmedCity);
        saveLastSearchedCity(trimmedCity);
        updateHourlyLink(trimmedCity);
        
        elements.cityInput.value = trimmedCity;
        
    } catch (error) {
        showError(error.message || 'An error occurred while fetching weather data.');
        elements.currentWeather.classList.remove('show');
        elements.forecastSection.classList.remove('show');
        elements.emptyState.style.display = 'block';
    } finally {
        hideLoading();
    }
};

const handleFormSubmit = (e) => {
    e.preventDefault();
    
    const cityName = elements.cityInput.value.trim();
    
    if (!cityName) {
        showValidationError('Please enter a city name');
        return;
    }
    
    if (!validateCityName(cityName)) {
        showValidationError('City name can only contain letters, spaces, and hyphens');
        return;
    }
    
    hideValidationError();
    searchWeather(cityName);
};

const handleInputChange = () => {
    const cityName = elements.cityInput.value.trim();
    
    if (cityName && !validateCityName(cityName)) {
        showValidationError('City name can only contain letters, spaces, and hyphens');
    } else {
        hideValidationError();
    }
};

const init = () => {
    if (!validateAPIKey()) {
        showError('⚠️ API key not configured! Please add your OpenWeatherMap API key in js/app.js (line 9). Get a free key at https://openweathermap.org/api');
    }
    
    loadFavorites();
    loadRecentSearches();
    
    renderFavorites();
    renderRecentSearches();
    
    const lastCity = loadLastSearchedCity();
    if (lastCity && validateAPIKey()) {
        elements.cityInput.value = lastCity;
        searchWeather(lastCity);
    }
    
    elements.searchForm.addEventListener('submit', handleFormSubmit);
    elements.cityInput.addEventListener('input', handleInputChange);
    
    elements.cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            elements.searchForm.dispatchEvent(new Event('submit'));
        }
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
