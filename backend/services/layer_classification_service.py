"""Layer classification based on KML metadata."""

def classify_layer(name: str, folder_path: str, description: str) -> str:
    combined = (name + " " + folder_path + " " + description).lower()
    
    if any(k in combined for k in ["zaun", "fence", "einzäunung"]):
        return "fence"
    if any(k in combined for k in ["straße", "weg", "road", "access", "zufahrt"]):
        return "road"
    if any(k in combined for k in ["grenze", "boundary", "plangebiet"]):
        return "boundary"
    if any(k in combined for k in ["pv", "modul", "table", "tisch"]):
        return "pv_table"
    if any(k in combined for k in ["trafo", "station", "wechselrichter"]):
        return "transformer"
        
    return "other"
