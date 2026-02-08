/**
 * Image Extractor v2
 * Uses @webtoon/psd and sharp for reliable layer image extraction
 * Now with group folder organization and merged group images!
 */

import { promises as fs } from 'fs';
import path from 'path';
import Psd from '@webtoon/psd';
import sharp from 'sharp';
import { sanitizeFilename, ensureDir } from '../utils/fs.js';

/**
 * Extract all layer images from a PSD file using @webtoon/psd
 * Groups are saved in separate folders with merged group images
 * @param {string} psdPath - Path to the PSD file
 * @param {string} outputDir - Output directory for images
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Array>} List of extracted images
 */
export async function extractLayerImages(psdPath, outputDir, onProgress) {
    const extractedImages = [];

    // Read and parse PSD file
    const psdBuffer = await fs.readFile(psdPath);
    const psdArrayBuffer = psdBuffer.buffer.slice(
        psdBuffer.byteOffset,
        psdBuffer.byteOffset + psdBuffer.byteLength
    );

    const psd = Psd.parse(psdArrayBuffer);

    // Ensure base output directory exists
    await ensureDir(outputDir);

    // Create groups folder for merged group images
    const groupsDir = path.join(outputDir, '_groups');
    await ensureDir(groupsDir);

    // Extract composite image (flattened)
    try {
        const compositePixels = await psd.composite();
        const compositePath = path.join(outputDir, 'composite.png');

        await sharp(Buffer.from(compositePixels), {
            raw: {
                width: psd.width,
                height: psd.height,
                channels: 4
            }
        })
            .png()
            .toFile(compositePath);

        extractedImages.push({
            name: 'composite',
            path: compositePath,
            type: 'composite',
            width: psd.width,
            height: psd.height
        });
        onProgress?.('composite.png');
    } catch (error) {
        console.warn(`  ⚠️  Could not extract composite image: ${error.message}`);
    }

    // Extract individual layer images with group organization
    await extractLayersWithGroups(psd.children, outputDir, groupsDir, extractedImages, [], onProgress, psd.width, psd.height);

    return extractedImages;
}

/**
 * Recursively extract images from layers with group folder organization
 */
async function extractLayersWithGroups(layers, outputDir, groupsDir, extractedImages, pathParts, onProgress, docWidth, docHeight) {
    for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        const layerName = layer.name || `Layer_${i}`;
        const sanitizedName = sanitizeFilename(layerName);
        const currentPath = [...pathParts, sanitizedName];

        // Skip hidden layers
        if (layer.isHidden) continue;

        // Check if this layer has children (group/folder)
        if (layer.children && layer.children.length > 0) {
            // Create a folder for this group
            const groupFolderPath = path.join(outputDir, currentPath.join('__'));
            await ensureDir(groupFolderPath);

            // Try to extract merged group image
            try {
                const groupPixels = await layer.composite();
                if (groupPixels && groupPixels.length > 0 && layer.width > 0 && layer.height > 0) {
                    // Save merged group image in the _groups folder
                    const groupFilename = `${currentPath.join('__')}_merged.png`;
                    const groupFilePath = path.join(groupsDir, groupFilename);

                    await sharp(Buffer.from(groupPixels), {
                        raw: {
                            width: layer.width,
                            height: layer.height,
                            channels: 4
                        }
                    })
                        .png()
                        .toFile(groupFilePath);

                    extractedImages.push({
                        name: `${layerName} (merged)`,
                        path: groupFilePath,
                        type: 'group-merged',
                        groupPath: currentPath.join('/'),
                        width: layer.width,
                        height: layer.height,
                        bounds: {
                            left: layer.left,
                            top: layer.top,
                            right: layer.left + layer.width,
                            bottom: layer.top + layer.height
                        }
                    });
                    onProgress?.(`[GROUP] ${groupFilename}`);
                }
            } catch (error) {
                // Some groups may not be compositable
            }

            // Process children - save them in the group folder
            await extractLayersInGroup(layer.children, groupFolderPath, extractedImages, currentPath, onProgress);
        } else {
            // Regular layer - save in main output directory
            try {
                if (layer.width > 0 && layer.height > 0) {
                    const pixels = await layer.composite();

                    if (pixels && pixels.length > 0) {
                        const filename = `${currentPath.join('__')}.png`;
                        const filePath = path.join(outputDir, filename);

                        await sharp(Buffer.from(pixels), {
                            raw: {
                                width: layer.width,
                                height: layer.height,
                                channels: 4
                            }
                        })
                            .png()
                            .toFile(filePath);

                        extractedImages.push({
                            name: layerName,
                            path: filePath,
                            type: layer.type || 'layer',
                            layerPath: currentPath.join('/'),
                            width: layer.width,
                            height: layer.height,
                            bounds: {
                                left: layer.left,
                                top: layer.top,
                                right: layer.left + layer.width,
                                bottom: layer.top + layer.height
                            }
                        });
                        onProgress?.(filename);
                    }
                }
            } catch (error) {
                // Skip layers that can't be composited
            }
        }
    }
}

/**
 * Extract layers inside a group folder
 */
async function extractLayersInGroup(layers, groupFolderPath, extractedImages, pathParts, onProgress) {
    for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        const layerName = layer.name || `Layer_${i}`;
        const sanitizedName = sanitizeFilename(layerName);
        const currentPath = [...pathParts, sanitizedName];

        // Skip hidden layers
        if (layer.isHidden) continue;

        // Nested group within a group
        if (layer.children && layer.children.length > 0) {
            // Create subfolder for nested group
            const nestedFolderPath = path.join(groupFolderPath, sanitizedName);
            await ensureDir(nestedFolderPath);

            // Extract merged nested group
            try {
                const nestedPixels = await layer.composite();
                if (nestedPixels && nestedPixels.length > 0 && layer.width > 0 && layer.height > 0) {
                    const nestedFilename = `_merged.png`;
                    const nestedFilePath = path.join(nestedFolderPath, nestedFilename);

                    await sharp(Buffer.from(nestedPixels), {
                        raw: {
                            width: layer.width,
                            height: layer.height,
                            channels: 4
                        }
                    })
                        .png()
                        .toFile(nestedFilePath);

                    extractedImages.push({
                        name: `${layerName} (merged)`,
                        path: nestedFilePath,
                        type: 'nested-group-merged',
                        groupPath: currentPath.join('/'),
                        width: layer.width,
                        height: layer.height
                    });
                    onProgress?.(`[NESTED] ${sanitizedName}/_merged.png`);
                }
            } catch (error) { }

            // Recursively extract children
            await extractLayersInGroup(layer.children, nestedFolderPath, extractedImages, currentPath, onProgress);
        } else {
            // Regular layer inside group
            try {
                if (layer.width > 0 && layer.height > 0) {
                    const pixels = await layer.composite();

                    if (pixels && pixels.length > 0) {
                        const filename = `${sanitizedName}.png`;
                        const filePath = path.join(groupFolderPath, filename);

                        await sharp(Buffer.from(pixels), {
                            raw: {
                                width: layer.width,
                                height: layer.height,
                                channels: 4
                            }
                        })
                            .png()
                            .toFile(filePath);

                        extractedImages.push({
                            name: layerName,
                            path: filePath,
                            type: layer.type || 'layer',
                            layerPath: currentPath.join('/'),
                            groupFolder: groupFolderPath,
                            width: layer.width,
                            height: layer.height,
                            bounds: {
                                left: layer.left,
                                top: layer.top,
                                right: layer.left + layer.width,
                                bottom: layer.top + layer.height
                            }
                        });
                        onProgress?.(filename);
                    }
                }
            } catch (error) {
                // Skip layers that can't be composited
            }
        }
    }
}

/**
 * Get quick info about the PSD without full extraction
 */
export async function getPsdInfo(psdPath) {
    const psdBuffer = await fs.readFile(psdPath);
    const psdArrayBuffer = psdBuffer.buffer.slice(
        psdBuffer.byteOffset,
        psdBuffer.byteOffset + psdBuffer.byteLength
    );

    const psd = Psd.parse(psdArrayBuffer);

    return {
        width: psd.width,
        height: psd.height,
        colorMode: psd.colorMode,
        bitDepth: psd.depth,
        layerCount: countLayers(psd.children),
        groupCount: countGroups(psd.children)
    };
}

function countLayers(layers) {
    let count = 0;
    for (const layer of layers) {
        count++;
        if (layer.children) {
            count += countLayers(layer.children);
        }
    }
    return count;
}

function countGroups(layers) {
    let count = 0;
    for (const layer of layers) {
        if (layer.children) {
            count++;
            count += countGroups(layer.children);
        }
    }
    return count;
}
