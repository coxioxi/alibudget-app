export type HexColor = `#${string}`;

export type Category = {
    id: string;
    name: string;
    color?: HexColor | SerializedColor | null;
    // Position on the Fixed and Non-Fixed tabs (0 = first); null for
    // categories created before ordering existed.
    fixedDisplayOrder?: number | null;
    nonFixedDisplayOrder?: number | null;
}

// How the backend's java.awt.Color is serialized by Jackson.
export type SerializedColor = {
    red: number;
    green: number;
    blue: number;
}