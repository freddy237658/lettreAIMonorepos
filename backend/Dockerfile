FROM php:8.3-cli

# 1. Définir le dossier de travail en premier
WORKDIR /var/www/html

# 2. Récupérer proprement le binaire Composer depuis son image officielle
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# 3. Installer les dépendances système requises pour Laravel et les extensions PHP
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    libzip-dev \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    libjpeg62-turbo-dev \
    libfreetype6-dev \
    && docker-php-ext-configure gd --with-jpeg --with-freetype \
    && docker-php-ext-install pdo_mysql zip gd mbstring xml bcmath \
    && rm -rf /var/lib/apt/lists/*

# 4. Copier les fichiers du projet Laravel dans le dossier de travail
COPY . /var/www/html

# 5. Exposer le port de l'application
EXPOSE 8000

# 6. Lancer le serveur de développement Laravel
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
