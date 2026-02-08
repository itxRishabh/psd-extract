/**
 * Image Extractor
 * Extracts and saves images from PSD layers
 */

import { promises as fs } from 'fs';
import path from 'path';
import agPsd from 'ag-psd';
const { writePng } = agPsd;
import { sanitizeFilename, getUniqueFilename } from '../utils/fs.js';

/**
 * Extract all images from PSD layers
 * @param {Object} psd - Parsed PSD document
 * @param {string} outputDir - Directory to save images
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Array>} List of extracted image info
 */
export async function extractImages(psd, outputDir, onProgress) {
    const extractedImages = [];

    // Extract composite (flattened) image
    if (psd.canvas) {
        const compositePath = await saveImage(psd.canvas, outputDir, 'composite');
        extractedImages.push({
            name: 'composite',
            path: compositePath,
            type: 'composite',
            width: psd.width,
            height: psd.height
        });
        onProgress?.('composite.png');
    }

    // Extract layer images
    if (psd.children) {
        await extractLayerImages(psd.children, outputDir, extractedImages, [], onProgress);
    }

    return extractedImages;
}

/**
 * Recursively extract images from layers
 */
async function extractLayerImages(layers, outputDir, extractedImages, pathParts, onProgress) {
    for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        const layerName = layer.name || `Layer_${i}`;
        const currentPath = [...pathParts, sanitizeFilename(layerName)];

        // Extract layer image if it has canvas data
        if (layer.canvas && !layer.children) {
            const filename = currentPath.join('__');
            const filePath = await saveImage(layer.canvas, outputDir, filename);

            if (filePath) {
                const imageInfo = {
                    name: layerName,
                    path: filePath,
                    type: getLayerImageType(layer),
                    layerPath: currentPath.join('/'),
                    width: layer.canvas.width,
                    height: layer.canvas.height,
                    bounds: {
                        left: layer.left,
                        top: layer.top,
                        right: layer.right,
                        bottom: layer.bottom
                    }
                };
                extractedImages.push(imageInfo);
                onProgress?.(path.basename(filePath));
            }
        }

        // Recursively process group children
        if (layer.children && layer.children.length > 0) {
            // Also extract the merged group image if available
            if (layer.canvas) {
                const groupFilename = currentPath.join('__') + '__merged';
                const filePath = await saveImage(layer.canvas, outputDir, groupFilename);

                if (filePath) {
                    extractedImages.push({
                        name: layerName + ' (merged)',
                        path: filePath,
                        type: 'group-merged',
                        layerPath: currentPath.join('/'),
                        width: layer.canvas.width,
                        height: layer.canvas.height
                    });
                    onProgress?.(path.basename(filePath));
                }
            }

            await extractLayerImages(layer.children, outputDir, extractedImages, currentPath, onProgress);
        }
    }
}

/**
 * Save canvas image to file as PNG
 */
async function saveImage(canvas, outputDir, baseName) {
    try {
        const filename = await getUniqueFilename(outputDir, baseName, '.png');
        const filePath = path.join(outputDir, filename);

        // Use ag-psd's writePng to convert canvas to PNG buffer
        const pngBuffer = writePng(canvas);
        await fs.writeFile(filePath, pngBuffer);

        return filePath;
    } catch (error) {
        console.error(`Failed to save image ${baseName}: ${error.message}`);
        return null;
    }
}

/**
 * Determine the type of layer image
 */
function getLayerImageType(layer) {
    if (layer.text) return 'text-rasterized';
    if (layer.placedLayer) return 'smart-object';
    if (layer.vectorFill || layer.vectorMask) return 'shape';
    return 'pixel';
}

/**
 * Extract thumbnail if available
 */
export async function extractThumbnail(psd, outputDir) {
    if (psd.imageResources?.thumbnail) {
        const thumbnail = psd.imageResources.thumbnail;
        if (thumbnail.canvas) {
            const filePath = await saveImage(thumbnail.canvas, outputDir, 'thumbnail');
            return filePath;
        }
    }
    return null;
}
