/**
 * Font Extractor
 * Extracts font information from text layers
 */

/**
 * Extract all font information from PSD layers
 * @param {Object} psd - Parsed PSD document
 * @returns {Object} Font information including unique fonts and usage
 */
export function extractFonts(psd) {
    const fontUsages = [];
    const uniqueFonts = new Set();

    if (psd.children) {
        collectFonts(psd.children, fontUsages, uniqueFonts, []);
    }

    // Also check for document-level font resources
    const documentFonts = [];
    if (psd.engineData?.DocumentResources?.FontSet) {
        psd.engineData.DocumentResources.FontSet.forEach(font => {
            if (font.Name) {
                documentFonts.push({
                    name: font.Name,
                    type: font.FontType,
                    synthetic: font.Synthetic
                });
                uniqueFonts.add(font.Name);
            }
        });
    }

    return {
        uniqueFonts: Array.from(uniqueFonts).sort(),
        usages: fontUsages,
        documentFonts,
        totalTextLayers: fontUsages.length
    };
}

/**
 * Recursively collect fonts from layers
 */
function collectFonts(layers, fontUsages, uniqueFonts, path) {
    for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        const layerName = layer.name || `Layer_${i}`;
        const currentPath = [...path, layerName];

        // Process text layers
        if (layer.text) {
            const textInfo = extractTextLayerFonts(layer, currentPath);
            if (textInfo) {
                fontUsages.push(textInfo);
                textInfo.fonts.forEach(f => uniqueFonts.add(f.name));
            }
        }

        // Recursively process group children
        if (layer.children && layer.children.length > 0) {
            collectFonts(layer.children, fontUsages, uniqueFonts, currentPath);
        }
    }
}

/**
 * Extract font information from a text layer
 */
function extractTextLayerFonts(layer, path) {
    const text = layer.text;
    if (!text) return null;

    const fonts = [];
    const styles = [];

    // Extract from style runs if available
    if (text.style) {
        const styleInfo = extractStyleInfo(text.style);
        if (styleInfo.font) {
            fonts.push(styleInfo);
        }
        styles.push(styleInfo);
    }

    // Extract from style ranges (for mixed formatting)
    if (text.styleRuns) {
        text.styleRuns.forEach((run, index) => {
            const styleInfo = extractStyleInfo(run.style);
            if (styleInfo.font) {
                // Avoid duplicates
                if (!fonts.find(f => f.name === styleInfo.font && f.size === styleInfo.size)) {
                    fonts.push({
                        name: styleInfo.font,
                        size: styleInfo.size,
                        style: styleInfo.fontStyle,
                        weight: styleInfo.fontWeight
                    });
                }
            }
            styles.push({
                index,
                length: run.length,
                ...styleInfo
            });
        });
    }

    // Fallback: check engineData for font info
    if (fonts.length === 0 && text.paragraphStyle) {
        // Some older PSD files store fonts differently
    }

    return {
        layerName: layer.name,
        layerPath: path.join('/'),
        textContent: text.text || '',
        textLength: (text.text || '').length,
        fonts: fonts.map(f => ({
            name: f.name || f.font || 'Unknown',
            size: f.size,
            style: f.style || f.fontStyle,
            weight: f.weight || f.fontWeight
        })),
        styles,
        paragraphStyle: text.paragraphStyle ? {
            alignment: text.paragraphStyle.justification,
            firstLineIndent: text.paragraphStyle.firstLineIndent,
            startIndent: text.paragraphStyle.startIndent,
            endIndent: text.paragraphStyle.endIndent,
            spaceBefore: text.paragraphStyle.spaceBefore,
            spaceAfter: text.paragraphStyle.spaceAfter,
            lineHeight: text.paragraphStyle.autoLeading ? 'auto' : text.paragraphStyle.leading
        } : null,
        bounds: layer.left !== undefined ? {
            left: layer.left,
            top: layer.top,
            right: layer.right,
            bottom: layer.bottom,
            width: layer.right - layer.left,
            height: layer.bottom - layer.top
        } : null
    };
}

/**
 * Extract style information from a style object
 */
function extractStyleInfo(style) {
    if (!style) return {};

    return {
        font: style.font?.name || style.fontName || null,
        size: style.fontSize,
        fontStyle: style.fontStyle || (style.fauxItalic ? 'italic' : 'normal'),
        fontWeight: style.fauxBold ? 'bold' : 'normal',
        color: style.fillColor ? rgbToHex(style.fillColor) : null,
        underline: style.underline,
        strikethrough: style.strikethrough,
        tracking: style.tracking,
        leading: style.leading,
        baselineShift: style.baselineShift,
        kerning: style.kerning,
        horizontalScale: style.horizontalScale,
        verticalScale: style.verticalScale
    };
}

/**
 * Convert RGB color object to hex string
 */
function rgbToHex(color) {
    if (!color) return null;

    const r = Math.round(color.r || 0);
    const g = Math.round(color.g || 0);
    const b = Math.round(color.b || 0);

    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

/**
 * Generate a font summary report
 */
export function generateFontSummary(fontData) {
    return {
        summary: `Found ${fontData.uniqueFonts.length} unique font(s) across ${fontData.totalTextLayers} text layer(s)`,
        fonts: fontData.uniqueFonts.map(fontName => {
            const usages = fontData.usages.filter(u =>
                u.fonts.some(f => f.name === fontName)
            );
            return {
                name: fontName,
                usageCount: usages.length,
                layers: usages.map(u => u.layerName)
            };
        })
    };
}
