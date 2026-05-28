""""Read DWG file binary header to extract bounding box.

DWG files contain a header section with the drawing extents
stored as double-precision floats. This reader extracts them
without any external converter.

Reference: OpenDesign Alliance DWG file specification
"""
import struct
import sys

def read_dwg_header(filepath):
    """Read basic header info from a DWG file."""
    with open(filepath, "rb") as f:
        data = f.read()
    
    # DWG magic: "AC" + version string
    magic = data[:6].decode("ascii", errors="replace")
    print(f"Magic: {magic}")
    
    # Map version strings to AutoCAD versions
    versions = {
        "AC1014": "AutoCAD R14",
        "AC1015": "AutoCAD 2000",
        "AC1018": "AutoCAD 2004",
        "AC1021": "AutoCAD 2007",
        "AC1024": "AutoCAD 2010",
        "AC1027": "AutoCAD 2013",
        "AC1032": "AutoCAD 2018+",
    }
    ver = versions.get(magic.strip(), f"Unknown ({magic})")
    print(f"Version: {ver}")
    print(f"File size: {len(data)} bytes")
    
    # Try to find EXTMIN and EXTMAX values
    # These are stored as pairs of doubles (8 bytes each)
    # Search for patterns that look like UTM or geographic coordinates
    
    # Strategy: scan for double pairs that look like coordinates
    found_coords = []
    for i in range(0, min(len(data) - 48, 50000), 1):
        try:
            x = struct.unpack_from("<d", data, i)[0]
            y = struct.unpack_from("<d", data, i + 8)[0]
            z = struct.unpack_from("<d", data, i + 16)[0]
            
            # Check if these look like UTM coordinates (Germany)
            if (100_000 < x < 1_000_000 and 
                4_000_000 < y < 7_000_000 and
                -1000 < z < 10000):
                found_coords.append((i, x, y, z))
        except:
            continue
    
    if found_coords:
        print(f"\nFound {len(found_coords)} potential UTM coordinate sets:")
        for offset,
<truncated 1126 bytes>