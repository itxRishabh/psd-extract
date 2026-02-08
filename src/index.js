#!/usr/bin/env node

/**
 * PSD Extract - Main CLI Entry Point
 * A comprehensive tool to extract all details from PSD files
 */

import { program } from 'commander';
import path from 'path';
import { promises as fs } from 'fs';
import chalk from 'chalk';

import { parsePsd, getFileStats } from './parser.js';
import { extractLayers } from './extractors/layers.js';
import { extractImages, extractThumbnail } from './extractors/images.js';
import { extractLayerImages as extractLayerImagesV2 } from './extractors/images-v2.js';
import { extractFonts, generateFontSummary } from './extractors/fonts.js';
import { extractMetadata } from './extractors/metadata.js';
import { createOutputStructure, writeJson } from './utils/fs.js';
import { ProgressReporter } from './utils/progress.js';

// Handle unhandled promise rejections (canvas loadImage errors)
process.on('unhandledRejection', (reason, promise) => {
    // Silently handle canvas loadImage errors that occur during fallback parsing
    if (reason?.message?.includes('Invalid image source')) {
        // Suppress this error - it's expected when layer image decoding fails
        return;
    }
    // For other unhandled rejections, log them
    console.error('Unhandled Rejection:', reason);
});

// Package info
const VERSION = '1.0.0';

program
    .name('psd-extract')
    .description('Extract all details from PSD files including layers, images, fonts, and metadata')
    .version(VERSION);

program
    .command('extract <file>')
    .description('Extract all data from a PSD file')
    .option('-o, --output <directory>', 'Output directory', './psd-output')
    .option('--images-only', 'Extract only images')
    .option('--fonts-only', 'Extract only font information')
    .option('--metadata-only', 'Extract only metadata')
    .option('--no-images', 'Skip image extraction')
    .option('--json-only', 'Output only JSON report without extracting images')
    .action(async (file, options) => {
        await runExtraction(file, options);
    });

program
    .command('info <file>')
    .description('Show quick info about a PSD file without full extraction')
    .action(async (file) => {
        await showQuickInfo(file);
    });

program.parse();

/**
 * Main extraction function
 */
async function runExtraction(filePath, options) {
    const progress = new ProgressReporter();

    try {
        // Validate file exists
        const absolutePath = path.resolve(filePath);
        const stats = await getFileStats(absolutePath);

        if (!absolutePath.toLowerCase().endsWith('.psd') && !absolutePath.toLowerCase().endsWith('.psb')) {
            throw new Error('File must be a .psd or .psb file');
        }

        const filename = path.basename(absolutePath);
        progress.start(filename, stats.size);

        // Parse the PSD file
        console.log(chalk.gray('  ⏳ Parsing PSD file...\n'));
        const psd = await parsePsd(absolutePath);
        progress.logDocumentInfo(psd);

        // Create output directory structure
        const outputDir = path.resolve(options.output);
        const outputPaths = await createOutputStructure(outputDir);

        // Initialize results
        const results = {
            file: {
                name: filename,
                path: absolutePath,
                size: stats.size,
                extractedAt: new Date().toISOString()
            },
            metadata: null,
            layers: null,
            fonts: null,
            images: []
        };

        // Extract metadata (always included)
        console.log(chalk.gray('  ⏳ Extracting metadata...\n'));
        results.metadata = extractMetadata(psd);

        // Handle extraction options
        if (options.metadataOnly) {
            // Only metadata
        } else if (options.fontsOnly) {
            // Only fonts
            console.log(chalk.gray('  ⏳ Extracting fonts...\n'));
            const fontData = extractFonts(psd);
            results.fonts = fontData;
            progress.logFontsFound(fontData.uniqueFonts);
        } else if (options.imagesOnly || options.jsonOnly === false) {
            // Only images
            if (!options.jsonOnly) {
                console.log(chalk.gray('  ⏳ Extracting images...\n'));
                results.images = await extractImages(
                    psd,
                    outputPaths.images,
                    (filename) => progress.logImageExtracted(filename)
                );
            }
        } else {
            // Full extraction (default)

            // Extract layers
            console.log(chalk.gray('  ⏳ Extracting layer structure...\n'));
            results.layers = extractLayers(psd);

            // Extract fonts
            console.log(chalk.gray('  ⏳ Extracting fonts...\n'));
            const fontData = extractFonts(psd);
            results.fonts = fontData;
            progress.logFontsFound(fontData.uniqueFonts);

            // Extract images (unless disabled) - use @webtoon/psd for reliable extraction
            if (options.images !== false && !options.jsonOnly) {
                console.log(chalk.gray('\n  ⏳ Extracting images with @webtoon/psd...\n'));
                results.images = await extractLayerImagesV2(
                    absolutePath,
                    outputPaths.images,
                    (filename) => progress.logImageExtracted(filename)
                );
            }
        }

        // Write JSON reports
        await writeJson(path.join(outputDir, 'report.json'), results);

        if (results.layers) {
            await writeJson(path.join(outputDir, 'layers.json'), results.layers);
        }

        if (results.fonts) {
            const fontSummary = generateFontSummary(results.fonts);
            await writeJson(path.join(outputDir, 'fonts.json'), {
                ...results.fonts,
                summary: fontSummary
            });
        }

        // Complete
        progress.complete(outputDir);

    } catch (error) {
        progress.error(error.message);
        process.exit(1);
    }
}

/**
 * Show quick info about a PSD file without full extraction
 */
async function showQuickInfo(filePath) {
    const progress = new ProgressReporter();

    try {
        const absolutePath = path.resolve(filePath);
        const stats = await getFileStats(absolutePath);
        const filename = path.basename(absolutePath);

        progress.start(filename, stats.size);

        console.log(chalk.gray('  ⏳ Parsing PSD file...\n'));
        const psd = await parsePsd(absolutePath);

        progress.logDocumentInfo(psd);

        // Extract and display metadata
        const metadata = extractMetadata(psd);

        console.log(chalk.yellow('  📊 Layer Counts:'));
        console.log(chalk.gray(`     Total:       ${chalk.white(metadata.layerCounts.total)}`));
        console.log(chalk.gray(`     Groups:      ${chalk.white(metadata.layerCounts.groups)}`));
        console.log(chalk.gray(`     Text:        ${chalk.white(metadata.layerCounts.textLayers)}`));
        console.log(chalk.gray(`     Shapes:      ${chalk.white(metadata.layerCounts.shapeLayers)}`));
        console.log(chalk.gray(`     Pixels:      ${chalk.white(metadata.layerCounts.pixelLayers)}`));
        console.log(chalk.gray(`     Smart Obj:   ${chalk.white(metadata.layerCounts.smartObjects)}`));
        console.log(chalk.gray(`     Hidden:      ${chalk.white(metadata.layerCounts.hiddenLayers)}`));

        // Extract fonts preview
        const fontData = extractFonts(psd);
        progress.logFontsFound(fontData.uniqueFonts);

        console.log(chalk.cyan('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));

    } catch (error) {
        progress.error(error.message);
        process.exit(1);
    }
}
