/**
 * Core PSD Parser
 * Handles loading and parsing PSD files using ag-psd
 */

import { promises as fs } from 'fs';
import agPsd from 'ag-psd';
import canvas from 'canvas';

// Initialize ag-psd with node-canvas
agPsd.initializeCanvas(canvas.createCanvas, canvas.loadImage);

const { readPsd } = agPsd;

/**
 * Parse a PSD file and return the document structure
 * Uses a two-pass approach: first tries with full image data,
 * falls back to metadata-only if there are decoding issues
 * @param {string} filePath - Path to the PSD file
 * @param {Object} options - Parsing options
 * @returns {Promise<Object>} Parsed PSD document
 */
export async function parsePsd(filePath, options = {}) {
    // Read the file as a buffer
    const nodeBuffer = await fs.readFile(filePath);

    // Convert Node.js Buffer to Uint8Array for ag-psd compatibility
    const uint8Array = new Uint8Array(nodeBuffer.buffer, nodeBuffer.byteOffset, nodeBuffer.byteLength);

    // First, try parsing without layer images (faster and more reliable)
    const psdBasic = readPsd(uint8Array, {
        skipCompositeImageData: true,
        skipLayerImageData: true,
        skipThumbnail: true,
    });

    // If user only wants metadata, return early
    if (options.metadataOnly) {
        return { ...psdBasic, _imagesSkipped: true };
    }

    // Try to parse with full image data
    try {
        const psdFull = readPsd(uint8Array, {
            skipCompositeImageData: false,
            skipLayerImageData: false,
            skipThumbnail: false,
        });
        return { ...psdFull, _imagesSkipped: false };
    } catch (error) {
        // If full parsing fails (common with complex PSDs), return basic parse
        console.warn(`  ⚠️  Some layer images couldn't be decoded, extracting metadata only...`);
        // Return basic data without any images (avoid async loadImage issues)
        return { ...psdBasic, _imagesSkipped: true };
    }
}

/**
 * Get file statistics
 * @param {string} filePath - Path to the file
 * @returns {Promise<Object>} File stats including size
 */
export async function getFileStats(filePath) {
    return await fs.stat(filePath);
}
