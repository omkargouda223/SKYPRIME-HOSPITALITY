import os

files_to_modify = [
    r"src\app\booking\page.tsx",
    r"src\app\bookings\page.tsx",
    r"src\app\contact\page.tsx",
    r"src\app\payment\[id]\page.tsx",
    r"src\app\payment\success\page.tsx",
    r"src\app\promotions\page.tsx",
    r"src\app\services\limousine\page.tsx",
    r"src\app\services\page.tsx",
    r"src\app\terms\page.tsx",
]

for file in files_to_modify:
    path = os.path.join(r"E:\airport-wow", file)
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        
        # We replace pt-6 back to pt-24 so it clears the navbar nicely, but is less than the original pt-32 on some pages
        content = content.replace("pt-6 px-6", "pt-24 px-6")
        content = content.replace("pt-6 relative", "pt-24 relative")
        content = content.replace("pt-6 pb-24", "pt-24 pb-24")
        content = content.replace("pt-6 pb-20", "pt-24 pb-20")

        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Updated {file}")
