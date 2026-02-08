/**
 * Metadata Extractor
 * Extracts document-level metadata from PSD files
 */

/**
 * Extract document metadata from PSD
 * @param {Object} psd - Parsed PSD document
 * @returns {Object} Document metadata
 */
export function extractMetadata(psd) {
    const metadata = {
        // Basic document info
        dimensions: {
            width: psd.width,
            height: psd.height
        },
        colorMode: getColorModeName(psd.colorMode),
        colorModeCode: psd.colorMode,
        bitsPerChannel: psd.bitsPerChannel,
        channels: psd.channels,

        // Resolution info
        resolution: extractResolution(psd),

        // Layer counts
        layerCounts: countLayerTypes(psd.children || []),

        // Guides
        guides: extractGuides(psd),

        // Slices
        slices: extractSlices(psd),

        // Grid and snapping
        gridAndGuideInfo: extractGridInfo(psd),

        // Color profile
        iccProfile: psd.imageResources?.iccProfile ? {
            present: true,
            name: psd.imageResources.iccProfileName || 'Unknown'
        } : { present: false },

        // Global layer mask
        globalLayerMaskInfo: psd.globalLayerMaskInfo || null,

        // Document resources
        documentResources: extractDocumentResources(psd)
    };

    return metadata;
}

/**
 * Get color mode name from code
 */
function getColorModeName(mode) {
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

/**
 * Extract resolution information
 */
function extractResolution(psd) {
    const res = psd.imageResources?.resolutionInfo;
    if (!res) {
        return { horizontal: 72, vertical: 72, unit: 'ppi' };
    }

    return {
        horizontal: res.horizontalResolution || 72,
        vertical: res.verticalResolution || 72,
        unit: res.horizontalResolutionUnit === 1 ? 'ppi' : 'ppc',
        widthUnit: res.widthUnit,
        heightUnit: res.heightUnit
    };
}

/**
 * Count layers by type
 */
function countLayerTypes(layers) {
    const counts = {
        total: 0,
        groups: 0,
        textLayers: 0,
        shapeLayers: 0,
        pixelLayers: 0,
        smartObjects: 0,
        adjustmentLayers: 0,
        hiddenLayers: 0
    };

    function countRecursive(layerList) {
        for (const layer of layerList) {
            counts.total++;

            if (layer.hidden) counts.hiddenLayers++;

            if (layer.children) {
                counts.groups++;
                countRecursive(layer.children);
            } else if (layer.text) {
                counts.textLayers++;
            } else if (layer.vectorFill || layer.vectorMask) {
                counts.shapeLayers++;
            } else if (layer.placedLayer) {
                counts.smartObjects++;
            } else if (layer.adjustment) {
                counts.adjustmentLayers++;
            } else {
                counts.pixelLayers++;
            }
        }
    }

    countRecursive(layers);
    return counts;
}

/**
 * Extract guide information
 */
function extractGuides(psd) {
    const guides = psd.imageResources?.guides;
    if (!guides || guides.length === 0) {
        return { horizontal: [], vertical: [], total: 0 };
    }

    const horizontal = [];
    const vertical = [];

    for (const guide of guides) {
        if (guide.direction === 'horizontal') {
            horizontal.push(guide.location);
        } else {
            vertical.push(guide.location);
        }
    }

    return {
        horizontal,
        vertical,
        total: guides.length
    };
}

/**
 * Extract slice information
 */
function extractSlices(psd) {
    const slices = psd.imageResources?.slices;
    if (!slices) return [];

    return slices.map(slice => ({
        id: slice.id,
        name: slice.name,
        type: slice.type,
        bounds: {
            left: slice.left,
            top: slice.top,
            right: slice.right,
            bottom: slice.bottom
        },
        url: slice.url,
        target: slice.target,
        message: slice.message,
        altTag: slice.altTag
    }));
}

/**
 * Extract grid and guide settings
 */
function extractGridInfo(psd) {
    const gridInfo = psd.imageResources?.gridAndGuidesInformation;
    if (!gridInfo) return null;

    return {
        gridSizeHorizontal: gridInfo.gridSizeHorizontal,
        gridSizeVertical: gridInfo.gridSizeVertical,
        gridSubdivisions: gridInfo.gridSubdivisions
    };
}

/**
 * Extract additional document resources
 */
function extractDocumentResources(psd) {
    const resources = {};

    if (psd.imageResources) {
        if (psd.imageResources.xmpMetadata) {
            resources.xmpMetadata = 'present';
        }
        if (psd.imageResources.captionDigest) {
            resources.captionDigest = psd.imageResources.captionDigest;
        }
        if (psd.imageResources.printScale) {
            resources.printScale = psd.imageResources.printScale;
        }
        if (psd.imageResources.printFlags) {
            resources.printFlags = psd.imageResources.printFlags;
        }
        if (psd.imageResources.backgroundColor) {
            resources.backgroundColor = psd.imageResources.backgroundColor;
        }
    }

    return resources;
}
