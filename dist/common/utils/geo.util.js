"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.distanceKm = distanceKm;
exports.formatDistance = formatDistance;
function distanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
}
function formatDistance(km) {
    if (km < 1)
        return `${Math.round(km * 1000)}m`;
    if (km < 100)
        return `${km.toFixed(1)}km`;
    return `${Math.round(km)}km`;
}
//# sourceMappingURL=geo.util.js.map