-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `avatar` TEXT NULL,
    `role` ENUM('ADMIN', 'EDITOR') NOT NULL DEFAULT 'ADMIN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blog_posts` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `titleAm` VARCHAR(191) NOT NULL DEFAULT '',
    `slug` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'MAKING BALEZAF',
    `categoryAm` VARCHAR(191) NOT NULL DEFAULT '',
    `excerpt` VARCHAR(191) NULL,
    `excerptAm` VARCHAR(191) NULL,
    `content` TEXT NOT NULL,
    `contentAm` TEXT NULL,
    `imageUrl` VARCHAR(191) NULL,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `authorId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `blog_posts_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vacancies` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `positionName` VARCHAR(191) NULL,
    `company` VARCHAR(191) NOT NULL DEFAULT 'Balezaf Alcohol & Liquors Factory PLC',
    `locations` JSON NOT NULL,
    `deadline` DATETIME(3) NULL,
    `salary` VARCHAR(191) NULL DEFAULT 'Competitive salary based on company scale',
    `team` VARCHAR(191) NULL DEFAULT 'Operations · Addis Ababa',
    `type` VARCHAR(191) NOT NULL DEFAULT 'Full-time',
    `location` VARCHAR(191) NOT NULL DEFAULT 'Addis Ababa',
    `description` TEXT NOT NULL,
    `requirements` TEXT NULL,
    `status` ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vacancy_applications` (
    `id` VARCHAR(191) NOT NULL,
    `vacancyId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `phoneNumber` VARCHAR(191) NULL,
    `gender` VARCHAR(191) NULL,
    `workExperience` VARCHAR(191) NULL,
    `languages` JSON NOT NULL,
    `skills` JSON NOT NULL,
    `workExperienceInformation` JSON NULL,
    `uploadedFiles` JSON NOT NULL,
    `resumeUrl` TEXT NULL,
    `coverLetter` TEXT NULL,
    `status` ENUM('PENDING', 'REVIEWING', 'INTERVIEWED', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `uploaded_files` (
    `id` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `storedName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uploaded_files_storedName_key`(`storedName`),
    INDEX `uploaded_files_applicationId_idx`(`applicationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `nameAm` VARCHAR(191) NOT NULL DEFAULT '',
    `category` VARCHAR(191) NOT NULL,
    `categoryAm` VARCHAR(191) NOT NULL DEFAULT '',
    `volume` VARCHAR(191) NOT NULL DEFAULT '750ml',
    `volumeAm` VARCHAR(191) NOT NULL DEFAULT '',
    `abv` VARCHAR(191) NOT NULL DEFAULT '40% Vol.',
    `abvAm` VARCHAR(191) NOT NULL DEFAULT '',
    `tagline` VARCHAR(191) NOT NULL DEFAULT '',
    `taglineAm` VARCHAR(191) NOT NULL DEFAULT '',
    `note` VARCHAR(191) NOT NULL DEFAULT '',
    `noteAm` VARCHAR(191) NOT NULL DEFAULT '',
    `imageKey` VARCHAR(191) NOT NULL DEFAULT 'gin',
    `imageUrl` TEXT NULL,
    `color` VARCHAR(191) NOT NULL DEFAULT '#52965b',
    `glowColor` VARCHAR(191) NOT NULL DEFAULT 'rgba(82, 150, 91, 0.45)',
    `aroma` VARCHAR(191) NOT NULL DEFAULT '',
    `aromaAm` VARCHAR(191) NOT NULL DEFAULT '',
    `palate` VARCHAR(191) NOT NULL DEFAULT '',
    `palateAm` VARCHAR(191) NOT NULL DEFAULT '',
    `finish` VARCHAR(191) NOT NULL DEFAULT '',
    `finishAm` VARCHAR(191) NOT NULL DEFAULT '',
    `serving` VARCHAR(191) NOT NULL DEFAULT '',
    `servingAm` VARCHAR(191) NOT NULL DEFAULT '',
    `isTopFlagship` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `events` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `titleAm` VARCHAR(191) NOT NULL DEFAULT '',
    `date` VARCHAR(191) NOT NULL,
    `dateAm` VARCHAR(191) NOT NULL DEFAULT '',
    `place` VARCHAR(191) NOT NULL,
    `placeAm` VARCHAR(191) NOT NULL DEFAULT '',
    `category` VARCHAR(191) NOT NULL DEFAULT 'UPCOMING EVENT',
    `categoryAm` VARCHAR(191) NOT NULL DEFAULT '',
    `text` TEXT NOT NULL,
    `textAm` VARCHAR(191) NOT NULL DEFAULT '',
    `image` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Published',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `testimonials` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('CUSTOMER', 'EMPLOYEE') NOT NULL,
    `author` VARCHAR(191) NULL,
    `title` VARCHAR(191) NULL,
    `titleAm` VARCHAR(191) NULL,
    `establishment` VARCHAR(191) NULL,
    `establishmentAm` VARCHAR(191) NULL,
    `rating` INTEGER NULL,
    `badge` VARCHAR(191) NULL,
    `initials` VARCHAR(191) NULL,
    `avatar` TEXT NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `name` VARCHAR(191) NULL,
    `role` VARCHAR(191) NULL,
    `tenure` VARCHAR(191) NULL,
    `image` TEXT NULL,
    `specialty` VARCHAR(191) NULL,
    `quote` TEXT NOT NULL,
    `quoteAm` TEXT NULL,
    `highlights` JSON NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inquiries` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `company` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `source` ENUM('HOME', 'CONTACT', 'ORDER') NOT NULL DEFAULT 'CONTACT',
    `status` ENUM('NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `orderArea` VARCHAR(191) NULL,
    `product` VARCHAR(191) NULL,
    `quantity` VARCHAR(191) NULL,
    `assignedTo` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `repliedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `inquiries_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `inquiries_assignedTo_idx`(`assignedTo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_settings` (
    `key` VARCHAR(191) NOT NULL,
    `value` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `community_stories` (
    `id` VARCHAR(191) NOT NULL,
    `badgeEn` VARCHAR(191) NOT NULL DEFAULT '',
    `badgeAm` VARCHAR(191) NOT NULL DEFAULT '',
    `locationEn` VARCHAR(191) NOT NULL DEFAULT '',
    `locationAm` VARCHAR(191) NOT NULL DEFAULT '',
    `titleEn` VARCHAR(191) NOT NULL DEFAULT '',
    `titleAm` VARCHAR(191) NOT NULL DEFAULT '',
    `descriptionEn` TEXT NOT NULL,
    `descriptionAm` TEXT NOT NULL,
    `image` TEXT NULL,
    `stats` JSON NOT NULL,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `about_sections` (
    `id` VARCHAR(191) NOT NULL,
    `variant` VARCHAR(191) NOT NULL DEFAULT 'process',
    `content` JSON NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `about_sections_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `about_timeline_entries` (
    `id` VARCHAR(191) NOT NULL,
    `yearEn` VARCHAR(191) NOT NULL DEFAULT '',
    `yearAm` VARCHAR(191) NOT NULL DEFAULT '',
    `titleEn` VARCHAR(191) NOT NULL DEFAULT '',
    `titleAm` VARCHAR(191) NOT NULL DEFAULT '',
    `descriptionEn` TEXT NOT NULL,
    `descriptionAm` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `about_timeline_entries_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `blog_posts` ADD CONSTRAINT `blog_posts_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vacancy_applications` ADD CONSTRAINT `vacancy_applications_vacancyId_fkey` FOREIGN KEY (`vacancyId`) REFERENCES `vacancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `uploaded_files` ADD CONSTRAINT `uploaded_files_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `vacancy_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

