/**
 * File System Utilities
 * Helpers for creating output directories and handling file paths
 */

import { promises as fs } from 'fs';
import path from 'path';

/**
 * Ensure a directory exists, create if it doesn't
 */
export async function ensureDir(dirPath) {
    try {
        await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
        if (error.code !== 'EEXIST') throw error;
    }
}

/**
 * Sanitize a filename by removing/replacing invalid characters
 */
export function sanitizeFilename(name) {
    return name
        .replace(/[<>:"/\\|?*]/g, '_')
        .replace(/\s+/g, '_')
        .replace(/__+/g, '_')
        .substring(0, 200); // Limit length
}

/**
 * Generate a unique filename if file already exists
 */
export async function getUniqueFilename(dirPath, baseName, ext) {
    let filename = `${baseName}${ext}`;
    let filePath = path.join(dirPath, filename);
    let counter = 1;

    while (await fileExists(filePath)) {
        filename = `${baseName}_${counter}${ext}`;
        filePath = path.join(dirPath, filename);
        counter++;
    }

    return filename;
}

/**
 * Check if a file exists
 */
export async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

/**
 * Write JSON to file with pretty formatting
 */
export async function writeJson(filePath, data) {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Create the output directory structure for extraction
 */
export async function createOutputStructure(outputDir) {
    await ensureDir(outputDir);
    await ensureDir(path.join(outputDir, 'images'));

    return {
        root: outputDir,
        images: path.join(outputDir, 'images'),
    };
}
