import { defineRegistryModule } from '../defineRegistryModule';

export const PIXEL_HOME_REGISTRY = defineRegistryModule({
    domain: "pixel-home", completeness: "COMPLETE",
    objectStores: [
        { physical: "pixel_home_assets", keyPath: "id" , indexes: [{ name: "createdAt", keyPath: "createdAt" }] },
        { physical: "pixel_home_layouts", keyPath: ["charId", "roomId"] , indexes: [{ name: "charId", keyPath: "charId" }] },
    ],
    datasets: [
        {
            id: "pixel-home.pixel-home-assets", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "pixel_home_assets" }],
            transfer: [{ field: "pixelHomeAssets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "像素小屋素材" },
        },
        {
            id: "pixel-home.pixel-home-layouts", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "pixel_home_layouts" }],
            transfer: [{ field: "pixelHomeLayouts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "像素小屋布局" },
        },
    ],
});
