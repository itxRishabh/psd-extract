/**
 * Progress Reporter
 * Provides visual feedback during extraction of large PSD files
 */

import chalk from 'chalk';

export class ProgressReporter {
    constructor() {
        this.startTime = Date.now();
        this.totalLayers = 0;
        this.processedLayers = 0;
        this.extractedImages = 0;
    }

    /**
     * Log the start of extraction
     */
    start(filename, fileSize) {
        console.log(chalk.cyan('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.bold.white('  🎨 PSD Extraction Tool'));
        console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));
        console.log(chalk.gray(`  File: ${chalk.white(filename)}`));
        console.log(chalk.gray(`  Size: ${chalk.white(this.formatSize(fileSize))}\n`));
    }

    /**
     * Log document info after parsing
     */
    logDocumentInfo(psd) {
        console.log(chalk.yellow('  📐 Document Info:'));
        console.log(chalk.gray(`     Dimensions: ${chalk.white(`${psd.width} × ${psd.height}`)}`));
        console.log(chalk.gray(`     Color Mode: ${chalk.white(this.getColorModeName(psd.colorMode))}`));
        console.log(chalk.gray(`     Bit Depth:  ${chalk.white(psd.bitsPerChannel + ' bits')}`));
        if (psd.children) {
            this.totalLayers = this.countLayers(psd.children);
            console.log(chalk.gray(`     Layers:     ${chalk.white(this.totalLayers)}\n`));
        }
    }

    /**
     * Count total layers recursively
     */
    countLayers(layers) {
        let count = 0;
        for (const layer of layers) {
            count++;
            if (layer.children) {
                count += this.countLayers(layer.children);
            }
        }
        return count;
    }

    /**
     * Log progress during layer processing
     */
    logLayerProgress(layerName, type) {
        this.processedLayers++;
        const icon = type === 'group' ? '📁' : type === 'text' ? '📝' : '🖼️';
        console.log(chalk.gray(`  ${icon} Processing: ${chalk.white(layerName.substring(0, 40))}`));
    }

    /**
     * Log image extraction
     */
    logImageExtracted(filename) {
        this.extractedImages++;
        console.log(chalk.green(`     ✓ Saved: ${chalk.white(filename)}`));
    }

    /**
     * Log fonts found
     */
    logFontsFound(fonts) {
        if (fonts.length > 0) {
            console.log(chalk.yellow('\n  🔤 Fonts Found:'));
            fonts.forEach(font => {
                console.log(chalk.gray(`     • ${chalk.white(font)}`));
            });
        }
    }

    /**
     * Log completion summary
     */
    complete(outputDir) {
        const duration = ((Date.now() - this.startTime) / 1000).toFixed(2);
        console.log(chalk.cyan('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.bold.green('  ✅ Extraction Complete!'));
        console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));
        console.log(chalk.gray(`  Layers Processed: ${chalk.white(this.processedLayers)}`));
        console.log(chalk.gray(`  Images Extracted: ${chalk.white(this.extractedImages)}`));
        console.log(chalk.gray(`  Time Elapsed:     ${chalk.white(duration + 's')}`));
        console.log(chalk.gray(`  Output:           ${chalk.white(outputDir)}\n`));
    }

    /**
     * Log error
     */
    error(message) {
        console.log(chalk.red(`\n  ❌ Error: ${message}\n`));
    }

    /**
     * Format file size to human readable
     */
    formatSize(bytes) {
        const units = ['B', 'KB', 'MB', 'GB'];
        let i = 0;
        while (bytes >= 1024 && i < units.length - 1) {
            bytes /= 1024;
            i++;
        }
        return `${bytes.toFixed(2)} ${units[i]}`;
    }

    /**
     * Get color mode name from number
     */
    getColorModeName(mode) {
        const modes = {
            0: 'Bitmap',
            1: 'Grayscale',
            2: 'Indexed',
            3: 'RGB',
            4: 'CMYK',
            7: 'Multichannel',
            8: 'Duotone',
            9: 'Lab'
        };
        return modes[mode] || 'Unknown';
    }
}
