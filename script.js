// Главный объект приложения
const CarAdmin = {
    // Инициализация приложения
    init: function () {
        this.loadCars();
        this.setupEventListeners();
        this.updateCarCount();

        // Инициализируем массив для хранения выбранных фотографий
        this.selectedPhotos = [];
    },

    // Загрузка автомобилей из localStorage
    loadCars: function () {
        const carsJSON = localStorage.getItem('carAdminCars');
        this.cars = carsJSON ? JSON.parse(carsJSON) : [];

        // Преобразуем base64 фотографии обратно в объекты
        this.cars.forEach(car => {
            if (car.photos && Array.isArray(car.photos)) {
                car.photos = car.photos.map(photo => {
                    if (typeof photo === 'string' && photo.startsWith('data:image')) {
                        return { data: photo };
                    }
                    return photo;
                });
            }
        });

        this.displayCars();
    },

    // Сохранение автомобилей в localStorage
    saveCars: function () {
        // Преобразуем объекты фото в base64 строки для сохранения
        const carsToSave = this.cars.map(car => {
            const carCopy = { ...car };
            if (carCopy.photos && Array.isArray(carCopy.photos)) {
                carCopy.photos = carCopy.photos.map(photo => {
                    if (photo.data) {
                        return photo.data;
                    }
                    return photo;
                });
            }
            return carCopy;
        });

        localStorage.setItem('carAdminCars', JSON.stringify(carsToSave));
    },

    // Обновление счетчика автомобилей
    updateCarCount: function () {
        const totalCarsElement = document.getElementById('total-cars');
        totalCarsElement.textContent = this.cars.length;
    },

    // Настройка обработчиков событий
    setupEventListeners: function () {
        // Обработчик отправки формы
        const carForm = document.getElementById('car-form');
        carForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addCar();
        });

        // Обработчик поиска
        const searchInput = document.getElementById('search-input');
        searchInput.addEventListener('input', () => {
            this.searchCars(searchInput.value);
        });

        // Обработчик кнопки очистки фотографий
        const clearPhotosBtn = document.getElementById('clear-photos');
        clearPhotosBtn.addEventListener('click', () => {
            this.clearSelectedPhotos();
        });

        // Обработчики для загрузки фотографий
        this.setupPhotoUpload();

        // Обработчики модального окна удаления
        const deleteModal = document.getElementById('delete-modal');
        const closeModalBtn = deleteModal.querySelector('.close-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete');

        closeModalBtn.addEventListener('click', () => {
            deleteModal.style.display = 'none';
        });

        cancelDeleteBtn.addEventListener('click', () => {
            deleteModal.style.display = 'none';
        });

        // Закрытие модального окна при клике вне его
        window.addEventListener('click', (e) => {
            if (e.target === deleteModal) {
                deleteModal.style.display = 'none';
            }

            const photoModal = document.getElementById('photo-modal');
            if (e.target === photoModal) {
                photoModal.style.display = 'none';
            }
        });

        // Обработчик подтверждения удаления
        const confirmDeleteBtn = document.getElementById('confirm-delete');
        confirmDeleteBtn.addEventListener('click', () => {
            this.deleteCar(this.carToDelete);
            deleteModal.style.display = 'none';
        });

        // Обработчики для модального окна фотографий
        this.setupPhotoModal();
    },

    // Настройка загрузки фотографий
    setupPhotoUpload: function () {
        const uploadArea = document.getElementById('photo-upload-area');
        const fileInput = document.getElementById('car-photos');
        const previewContainer = document.getElementById('photo-preview');

        // Клик по области загрузки
        uploadArea.addEventListener('click', () => {
            fileInput.click();
        });

        // Обработчик выбора файлов
        fileInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');

            if (e.dataTransfer.files.length) {
                this.handleFileSelect(e.dataTransfer.files);
            }
        });
    },

    // Обработка выбранных файлов
    handleFileSelect: function (files) {
        // Ограничиваем количество фотографий
        const remainingSlots = 5 - this.selectedPhotos.length;
        if (remainingSlots <= 0) {
            this.showNotification('Можно загрузить не более 5 фотографий', 'error');
            return;
        }

        const filesToProcess = Array.from(files).slice(0, remainingSlots);

        filesToProcess.forEach(file => {
            // Проверяем тип файла
            if (!file.type.match('image.*')) {
                this.showNotification('Пожалуйста, выберите только изображения', 'error');
                return;
            }

            // Проверяем размер файла (до 2MB)
            if (file.size > 2 * 1024 * 1024) {
                this.showNotification(`Файл ${file.name} слишком большой (максимум 2MB)`, 'error');
                return;
            }

            // Создаем объект FileReader для чтения файла
            const reader = new FileReader();

            reader.onload = (e) => {
                // Добавляем фото в массив выбранных
                this.selectedPhotos.push({
                    name: file.name,
                    data: e.target.result,
                    type: file.type
                });

                // Обновляем превью
                this.updatePhotoPreview();
            };

            reader.readAsDataURL(file);
        });
    },

    // Обновление превью фотографий
    updatePhotoPreview: function () {
        const previewContainer = document.getElementById('photo-preview');
        previewContainer.innerHTML = '';

        this.selectedPhotos.forEach((photo, index) => {
            const previewDiv = document.createElement('div');
            previewDiv.className = 'preview-image';

            previewDiv.innerHTML = `
                <img src="${photo.data}" alt="Превью ${index + 1}">
                <button class="remove-photo" data-index="${index}">
                    <i class="fas fa-times"></i>
                </button>
            `;

            previewContainer.appendChild(previewDiv);

            // Обработчик удаления фото из превью
            const removeBtn = previewDiv.querySelector('.remove-photo');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removePhoto(index);
            });
        });
    },

    // Удаление фото из выбранных
    removePhoto: function (index) {
        this.selectedPhotos.splice(index, 1);
        this.updatePhotoPreview();
    },

    // Очистка всех выбранных фотографий
    clearSelectedPhotos: function () {
        this.selectedPhotos = [];
        this.updatePhotoPreview();
        document.getElementById('car-photos').value = '';
    },

    // Настройка модального окна фотографий
    setupPhotoModal: function () {
        this.currentPhotoIndex = 0;
        this.currentPhotos = [];

        const photoModal = document.getElementById('photo-modal');
        const closeModalBtn = photoModal.querySelector('.close-modal');

        closeModalBtn.addEventListener('click', () => {
            photoModal.style.display = 'none';
        });

        // Обработчики кнопок навигации
        const prevBtn = document.getElementById('prev-photo');
        const nextBtn = document.getElementById('next-photo');

        prevBtn.addEventListener('click', () => {
            if (this.currentPhotoIndex > 0) {
                this.currentPhotoIndex--;
                this.updatePhotoModal();
            }
        });

        nextBtn.addEventListener('click', () => {
            if (this.currentPhotoIndex < this.currentPhotos.length - 1) {
                this.currentPhotoIndex++;
                this.updatePhotoModal();
            }
        });
    },

    // Показ модального окна с фотографиями
    showPhotoModal: function (carId) {
        const car = this.cars.find(c => c.id === carId);
        if (!car || !car.photos || car.photos.length === 0) return;

        this.currentPhotos = car.photos;
        this.currentPhotoIndex = 0;

        const photoModal = document.getElementById('photo-modal');
        const modalTitle = document.getElementById('photo-modal-title');

        modalTitle.textContent = `${car.brand} ${car.model} - фотографии`;

        this.updatePhotoModal();
        photoModal.style.display = 'flex';
    },

    // Обновление содержимого модального окна фотографий
    updatePhotoModal: function () {
        if (this.currentPhotos.length === 0) return;

        const currentPhoto = this.currentPhotos[this.currentPhotoIndex];
        const photoImg = document.getElementById('current-photo');
        const currentIndexSpan = document.getElementById('current-photo-index');
        const totalPhotosSpan = document.getElementById('total-photos');
        const prevBtn = document.getElementById('prev-photo');
        const nextBtn = document.getElementById('next-photo');

        // Устанавливаем фото
        photoImg.src = currentPhoto.data || currentPhoto;

        // Обновляем счетчик
        currentIndexSpan.textContent = this.currentPhotoIndex + 1;
        totalPhotosSpan.textContent = this.currentPhotos.length;

        // Управляем состоянием кнопок
        prevBtn.disabled = this.currentPhotoIndex === 0;
        nextBtn.disabled = this.currentPhotoIndex === this.currentPhotos.length - 1;
    },

    // Добавление нового автомобиля
    addCar: function () {
        // Получаем значения из формы
        const brand = document.getElementById('brand').value.trim();
        const model = document.getElementById('model').value.trim();
        const year = parseInt(document.getElementById('year').value);
        const price = parseInt(document.getElementById('price').value);
        const color = document.getElementById('color').value.trim();
        const engine = document.getElementById('engine').value;
        const power = parseInt(document.getElementById('power').value);
        const mileage = parseInt(document.getElementById('mileage').value);
        const description = document.getElementById('description').value.trim();

        // Проверяем обязательные поля
        if (!brand || !model || !price) {
            this.showNotification('Заполните обязательные поля: марка, модель и цена', 'error');
            return;
        }

        // Создаем объект автомобиля
        const car = {
            id: Date.now(), // Используем временную метку как ID
            brand,
            model,
            year,
            price,
            color,
            engine,
            power,
            mileage,
            description,
            photos: [...this.selectedPhotos] // Копируем выбранные фотографии
        };

        // Добавляем автомобиль в массив
        this.cars.unshift(car); // Добавляем в начало массива

        // Сохраняем в localStorage
        this.saveCars();

        // Обновляем отображение
        this.displayCars();
        this.updateCarCount();

        // Показываем уведомление
        this.showNotification('Автомобиль успешно добавлен!', 'success');

        // Очищаем форму
        document.getElementById('car-form').reset();
        document.getElementById('year').value = 2020;
        this.clearSelectedPhotos();
    },

    // Отображение автомобилей
    displayCars: function (carsArray = this.cars) {
        const carsList = document.getElementById('cars-list');
        const noCarsMessage = document.getElementById('no-cars-message');

        // Очищаем список
        carsList.innerHTML = '';

        // Показываем или скрываем сообщение "нет автомобилей"
        if (carsArray.length === 0) {
            noCarsMessage.style.display = 'block';
            return;
        } else {
            noCarsMessage.style.display = 'none';
        }

        // Добавляем каждый автомобиль в список
        carsArray.forEach(car => {
            const carCard = this.createCarCard(car);
            carsList.appendChild(carCard);
        });
    },

    // Создание карточки автомобиля
    createCarCard: function (car) {
        const carCard = document.createElement('div');
        carCard.className = 'car-card';
        carCard.dataset.id = car.id;

        // Форматирование цены с пробелами
        const formattedPrice = car.price.toLocaleString('ru-RU');

        // Проверяем наличие фотографий
        const hasPhotos = car.photos && car.photos.length > 0;

        // Создаем содержимое карточки
        carCard.innerHTML = `
            <button class="delete-btn" title="Удалить автомобиль">
                <i class="fas fa-trash"></i>
            </button>
            <div class="car-header">
                <div class="car-title">${car.brand} ${car.model}</div>
                <div class="car-year">${car.year} год</div>
            </div>
            <div class="car-price">${formattedPrice} руб.</div>
            
            <!-- Блок с фотографиями -->
            <div class="car-photos">
                ${hasPhotos ? `
                    <div class="car-photo-container">
                        <img src="${car.photos[0].data || car.photos[0]}" 
                             alt="${car.brand} ${car.model}" 
                             class="main-photo">
                    </div>
                    <button class="view-photos-btn" data-car-id="${car.id}">
                        <i class="fas fa-images"></i>
                        Показать все фото (${car.photos.length})
                    </button>
                ` : `
                    <div class="car-photo-container">
                        <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #999;">
                            <i class="fas fa-car" style="font-size: 3rem;"></i>
                        </div>
                    </div>
                    <button class="view-photos-btn" disabled style="background-color: #ccc;">
                        <i class="fas fa-images"></i>
                        Нет фотографий
                    </button>
                `}
            </div>
            
            <div class="car-details">
                <div class="car-detail">
                    <i class="fas fa-palette"></i>
                    <span>${car.color}</span>
                </div>
                <div class="car-detail">
                    <i class="fas fa-cogs"></i>
                    <span>${car.engine}</span>
                </div>
                <div class="car-detail">
                    <i class="fas fa-bolt"></i>
                    <span>${car.power} л.с.</span>
                </div>
                <div class="car-detail">
                    <i class="fas fa-tachometer-alt"></i>
                    <span>${car.mileage.toLocaleString('ru-RU')} км</span>
                </div>
            </div>
            ${car.description ? `<div class="car-description">${car.description}</div>` : ''}
        `;

        // Добавляем обработчик удаления
        const deleteBtn = carCard.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => {
            this.showDeleteModal(car);
        });

        // Добавляем обработчик для просмотра фотографий
        if (hasPhotos) {
            const viewPhotosBtn = carCard.querySelector('.view-photos-btn');
            viewPhotosBtn.addEventListener('click', () => {
                this.showPhotoModal(car.id);
            });

            // Также можно кликнуть на само фото для просмотра
            const mainPhoto = carCard.querySelector('.main-photo');
            if (mainPhoto) {
                mainPhoto.addEventListener('click', () => {
                    this.showPhotoModal(car.id);
                });
            }
        }

        return carCard;
    },

    // Показ модального окна удаления
    showDeleteModal: function (car) {
        this.carToDelete = car.id;

        const deleteModal = document.getElementById('delete-modal');
        const carInfo = document.getElementById('car-to-delete');

        carInfo.textContent = `${car.brand} ${car.model}, ${car.year} год`;

        deleteModal.style.display = 'flex';
    },

    // Удаление автомобиля
    deleteCar: function (carId) {
        // Находим индекс автомобиля
        const carIndex = this.cars.findIndex(car => car.id === carId);

        if (carIndex !== -1) {
            // Удаляем автомобиль из массива
            this.cars.splice(carIndex, 1);

            // Сохраняем изменения
            this.saveCars();

            // Обновляем отображение
            this.displayCars();
            this.updateCarCount();

            // Обновляем поиск, если есть активный поисковый запрос
            const searchInput = document.getElementById('search-input');
            if (searchInput.value) {
                this.searchCars(searchInput.value);
            }

            // Показываем уведомление
            this.showNotification('Автомобиль удален!', 'error');
        }
    },

    // Поиск автомобилей
    searchCars: function (searchTerm) {
        const term = searchTerm.toLowerCase().trim();

        if (term === '') {
            this.displayCars();
            return;
        }

        // Фильтруем автомобили
        const filteredCars = this.cars.filter(car => {
            return car.brand.toLowerCase().includes(term) ||
                car.model.toLowerCase().includes(term);
        });

        // Отображаем отфильтрованные автомобили
        this.displayCars(filteredCars);

        // Если ничего не найдено, показываем сообщение
        const carsList = document.getElementById('cars-list');
        if (filteredCars.length === 0 && term !== '') {
            const noResults = document.createElement('div');
            noResults.className = 'no-results';
            noResults.innerHTML = `
                <i class="fas fa-search"></i>
                <p>Автомобили по запросу "${searchTerm}" не найдены</p>
            `;
            carsList.appendChild(noResults);
        }
    },

    // Показ уведомления
    showNotification: function (message, type = 'success') {
        // Создаем элемент уведомления
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        // Добавляем на страницу
        document.body.appendChild(notification);

        // Удаляем через 3 секунды
        setTimeout(() => {
            notification.remove();
        }, 3000);
    },

    // Массив для хранения автомобилей
    cars: [],

    // Массив для хранения выбранных фотографий
    selectedPhotos: [],

    // ID автомобиля для удаления
    carToDelete: null,

    // Данные для модального окна фотографий
    currentPhotos: [],
    currentPhotoIndex: 0
};

// Инициализация приложения при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    CarAdmin.init();
});