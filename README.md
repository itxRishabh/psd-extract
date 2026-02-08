<div align="center">

<img src="web/logo.png" alt="LayerExtract Logo" width="120" />

# LayerExtract

**🎨 Extract layers, images & fonts from PSD files — 100% in your browser, no uploads!**

[![Made with JavaScript](https://img.shields.io/badge/Made%20with-JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Powered by @webtoon/psd](https://img.shields.io/badge/Powered%20by-@webtoon/psd-1773cf?style=for-the-badge)](https://github.com/nicholaslwjohn/psd)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

[**🚀 Try it Live**](#usage) • [**📦 Features**](#features) • [**🛠️ CLI Tool**](#cli-tool)

---

</div>

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🖼️ **Smart Asset Export** | Automatically extracts all layers as PNG with transparency preserved |
| 🔤 **Font Detection** | Identifies fonts, weights, and sizes from text layers |
| 🔐 **100% Offline** | Files never leave your device — complete privacy |
| 📦 **ZIP Download** | Download all extracted images in one click |
| 🌐 **No Installation** | Works directly in your browser |
| ⚡ **Lightning Fast** | Powered by WebAssembly for native-like performance |

## 🖥️ Screenshot

<div align="center">
<img src="web/screenshot.png" alt="LayerExtract Interface" width="800" />
</div>

## 🚀 Usage

### Browser Tool (Recommended)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/itxrishabh/psd-extract.git
   cd psd-extract/web
   ```

2. **Start a local server:**
   ```bash
   python3 -m http.server 8080
   ```

3. **Open in browser:**
   ```
   http://localhost:8080
   ```

4. **Drop your PSD file** and extract away! 🎉

### CLI Tool

For batch processing or automation:

```bash
# Install dependencies
npm install

# Extract layers from a PSD
node src/index.js extract your-file.psd --output ./output

# Get file info
node src/index.js info your-file.psd
```

**Output structure:**
```
output/
├── report.json      # Complete extraction report
├── layers.json      # Layer structure data
├── fonts.json       # Font information
└── images/
    ├── composite.png
    ├── _groups/     # Merged group images
    └── Layer_*.png  # Individual layers
```

## 🛠️ Tech Stack

- **Frontend:** HTML5, Tailwind CSS, JavaScript (ES Modules)
- **PSD Parsing:** [@webtoon/psd](https://github.com/nicholaslwjohn/psd) (WebAssembly)
- **CLI:** Node.js with [ag-psd](https://github.com/nicholaslwjohn/psd) + Sharp
- **Design:** Glassmorphism, Space Grotesk font, Material Icons

## 📋 Supported Formats

| Format | Extension | Status |
|--------|-----------|--------|
| Photoshop Document | `.psd` | ✅ Supported |
| Large Document | `.psb` | ✅ Supported |

## 🤝 Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Made with ❤️ by [Rishabh](https://github.com/itxrishabh)**

</div>
