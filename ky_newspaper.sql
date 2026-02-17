CREATE TABLE IF NOT EXISTS `ky_newspaper` (
    `id` INT(11) NOT NULL DEFAULT '1',
    `data` LONGTEXT NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
    PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Varsayılan boş data (isteğe bağlı)
-- INSERT IGNORE INTO `ky_newspaper` (`id`, `data`) VALUES (1, '[]');
