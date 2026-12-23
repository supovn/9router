import { NextResponse } from "next/server";
import { getVirtualModels, setVirtualModel, deleteVirtualModel } from "@/lib/db/index.js";

export const dynamic = "force-dynamic";

function clean(value, allowSlash) {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > 256 || /[\s\0|]/.test(v)) return null;
  if (!allowSlash && v.includes("/")) return null;
  return v;
}

// GET /api/models/virtual?providerAlias=cc
export async function GET(request) {
  try {
    const providerAlias = new URL(request.url).searchParams.get("providerAlias");
    const all = await getVirtualModels();
    const models = providerAlias ? all.filter((m) => m.providerAlias === providerAlias) : all;
    return NextResponse.json({ models });
  } catch (error) {
    console.log("Error fetching virtual models:", error);
    return NextResponse.json({ error: "Failed to fetch virtual models" }, { status: 500 });
  }
}

// PUT /api/models/virtual { providerAlias, id, target, previousId? } — create/update
export async function PUT(request) {
  try {
    const body = await request.json();
    const providerAlias = clean(body.providerAlias, false);
    const id = clean(body.id, true);
    const target = clean(body.target, true);
    if (!providerAlias || !id || !target || !target.includes("/")) {
      return NextResponse.json({ error: "providerAlias, id and target (provider/model) required" }, { status: 400 });
    }
    if (target === `${providerAlias}/${id}`) {
      return NextResponse.json({ error: "Virtual model cannot target itself" }, { status: 400 });
    }
    await setVirtualModel({ providerAlias, id, target });
    const previousId = clean(body.previousId, true);
    if (previousId && previousId !== id) await deleteVirtualModel(providerAlias, previousId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.log("Error saving virtual model:", error);
    return NextResponse.json({ error: "Failed to save virtual model" }, { status: 500 });
  }
}

// DELETE /api/models/virtual?providerAlias=cc&id=claude-opus-5
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const providerAlias = searchParams.get("providerAlias");
    const id = searchParams.get("id");
    if (!providerAlias || !id) {
      return NextResponse.json({ error: "providerAlias and id required" }, { status: 400 });
    }
    await deleteVirtualModel(providerAlias, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.log("Error deleting virtual model:", error);
    return NextResponse.json({ error: "Failed to delete virtual model" }, { status: 500 });
  }
}
