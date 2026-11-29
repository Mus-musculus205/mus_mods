import { defineRegistryModule } from '../defineRegistryModule';

export const MCP_REGISTRY = defineRegistryModule({
    domain: "mcp", completeness: "COMPLETE",
    datasets: [
        {
            id: "mcp.luckin-local", role: "config",
            storage: [],
            transfer: [{ field: "luckinLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "瑞幸配置" },
        },
        {
            id: "mcp.mcd-local", role: "config",
            storage: [],
            transfer: [{ field: "mcdLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "麦当劳配置" },
        },
        {
            id: "mcp.mcp-local", role: "config",
            storage: [],
            transfer: [{ field: "mcpLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "MCP 服务器配置" },
        },
    ],
});
