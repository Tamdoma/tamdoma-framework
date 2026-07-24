const rootAsset = "/bundle-image.jpg";
const paddedRoot = " / ";
const skipped = ["/", "relative.jpg", "../relative.jpg", "https://example.com/image.jpg", "//cdn.example.com/image.jpg", "data:image/svg+xml,%3Csvg%3E", "blob:fixture", "#fragment", "?query=true"];
void rootAsset;
void paddedRoot;
void skipped;
