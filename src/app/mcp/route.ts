export { serve as POST } from "../../mcp";
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
