/*
  Warnings:

  - You are about to drop the `email_logs` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `email_logs` DROP FOREIGN KEY `email_logs_user_id_fkey`;

-- DropTable
DROP TABLE `email_logs`;
