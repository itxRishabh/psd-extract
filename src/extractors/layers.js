/**
 * Layer Extractor
 * Handles extraction and traversal of PSD layer tree
 */

/**
 * Extract all layers from the PSD document
 * @param {Object} psd - Parsed PSD document
 * @returns {Object} Layer tree structure
 */
export function extractLayers(psd) {
    if (!psd.children || psd.children.length === 0) {
        return { layers: [], totalCount: 0 };
    }

    const layers = processLayers(psd.children, []);
    const totalCount = countTotalLayers(layers);

    return { layers, totalCount };
}

/**
 * Process layers recursively
 * @param {Array} layers - Array of layer objects
 * @param {Array} path - Current path in the layer tree
 * @returns {Array} Processed layer data
 */
function processLayers(layers, path) {
    return layers.map((layer, index) => {
        const layerPath = [...path, layer.name || `Layer_${index}`];

        const layerData = {
            name: layer.name || `Unnamed_Layer_${index}`,
            path: layerPath.join('/'),
            type: getLayerType(layer),
            visible: !layer.hidden,
            opacity: layer.opacity !== undefined ? Math.round((layer.opacity / 255) * 100) : 100,
            blendMode: layer.blendMode || 'normal',
            bounds: layer.left !== undefined ? {
                left: layer.left,
                top: layer.top,
                right: layer.right,
                bottom: layer.bottom,
                width: layer.right - layer.left,
                height: layer.bottom - layer.top
            } : null,
            hasImage: hasImageData(layer),
            isGroup: !!layer.children,
            isTextLayer: !!layer.text,
        };

        // Add text content if it's a text layer
        if (layer.text) {
            layerData.text = extractTextInfo(layer);
        }

        // Add layer effects if present
        if (layer.effects) {
            layerData.effects = extractEffects(layer.effects);
        }

        // Add masks info if present
        if (layer.mask) {
            layerData.mask = {
                left: layer.mask.left,
                top: layer.mask.top,
                right: layer.mask.right,
                bottom: layer.mask.bottom,
                defaultColor: layer.mask.defaultColor,
                disabled: layer.mask.disabled
            };
        }

        // Recursively process children (groups)
        if (layer.children && layer.children.length > 0) {
            layerData.children = processLayers(layer.children, layerPath);
        }

        return layerData;
    });
}

/**
 * Determine the type of layer
 */
function getLayerType(layer) {
    if (layer.children) return 'group';
    if (layer.text) return 'text';
    if (layer.vectorFill || layer.vectorMask || layer.vectorStroke) return 'shape';
    if (layer.placedLayer) return 'smart-object';
    if (layer.adjustment) return 'adjustment';
    return 'pixel';
}

/**
 * Check if layer has extractable image data
 */
function hasImageData(layer) {
    return !!(layer.canvas || layer.imageData);
}

/**
 * Extract text information from a text layer
 */
function extractTextInfo(layer) {
    const text = layer.text;

    return {
        content: text.text || '',
        transform: text.transform,
        antiAlias: text.antiAlias,
        gridding: text.gridding,
        orientation: text.orientation,
    };
}

/**
 * Extract layer effects information
 */
function extractEffects(effects) {
    const effectsData = {};

    if (effects.dropShadow) {
        effectsData.dropShadow = effects.dropShadow.map(ds => ({
            enabled: ds.enabled,
            opacity: ds.opacity,
            angle: ds.angle,
            distance: ds.distance,
            spread: ds.spread,
            size: ds.size,
            color: ds.color
        }));
    }

    if (effects.innerShadow) {
        effectsData.innerShadow = effects.innerShadow.map(is => ({
            enabled: is.enabled,
            opacity: is.opacity,
            angle: is.angle,
            distance: is.distance,
            size: is.size,
            color: is.color
        }));
    }

    if (effects.bevel) {
        effectsData.bevel = {
            enabled: effects.bevel.enabled,
            style: effects.bevel.style,
            depth: effects.bevel.depth,
            size: effects.bevel.size,
            angle: effects.bevel.angle
        };
    }

    if (effects.solidFill) {
        effectsData.solidFill = effects.solidFill.map(sf => ({
            enabled: sf.enabled,
            color: sf.color,
            opacity: sf.opacity
        }));
    }

    if (effects.stroke) {
        effectsData.stroke = effects.stroke.map(s => ({
            enabled: s.enabled,
            size: s.size,
            position: s.position,
            color: s.color,
            opacity: s.opacity
        }));
    }

    return effectsData;
}

/**
 * Count total number of layers including nested
 */
function countTotalLayers(layers) {
    let count = 0;
    for (const layer of layers) {
        count++;
        if (layer.children) {
            count += countTotalLayers(layer.children);
        }
    }
    return count;
}

/**
 * Flatten layer tree to a single array (for iteration)
 */
export function flattenLayers(layers) {
    const result = [];

    function traverse(layerList, originalLayers) {
        layerList.forEach((layer, index) => {
            result.push({
                ...layer,
                _original: originalLayers[index]
            });
            if (layer.children && originalLayers[index]?.children) {
                traverse(layer.children, originalLayers[index].children);
            }
        });
    }

    return result;
}
