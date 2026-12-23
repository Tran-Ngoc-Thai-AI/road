# Nguồn tài sản

Mọi file trong `public/assets/` phải có tên ở đây. `test/assets.test.ts` kiểm tra việc này.

Giấy phép CC0: dùng tự do, không bắt buộc ghi nguồn. Poly Haven: https://polyhaven.com/license

| File | Nguồn | Giấy phép |
|---|---|---|
| `textures/road.webp`, `textures/road_n.webp` | https://polyhaven.com/a/aerial_asphalt_01 | CC0 |
| `textures/walk.webp`, `textures/walk_n.webp` | https://polyhaven.com/a/pavement_03 | CC0 |
| `textures/wall.webp`, `textures/wall_n.webp` | https://polyhaven.com/a/white_plaster_02 | CC0 |
| `textures/grass.webp`, `textures/grass_n.webp` | https://polyhaven.com/a/leafy_grass | CC0 |
| `textures/sky-morning.webp` | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 |
| `textures/sky-rain.webp` | https://polyhaven.com/a/overcast_soil_puresky | CC0 |
| `textures/wet.webp` | Tự tạo bằng `tools/textures/build.py` | Của dự án |
| `models/riders.glb` | Tự dựng bằng `tools/blender/riders.py` | Của dự án |
| `models/street.glb` | Tự dựng bằng `tools/blender/street.py` | Của dự án |
| `models/city.glb` | Tự dựng bằng `tools/blender/city.py` | Của dự án |

Dựng lại toàn bộ texture: `python tools/textures/build.py <thư mục tạm>`, cần Pillow và numpy.

Dựng lại model: `blender --background --factory-startup --python tools/blender/<tên>.py`, đã chạy với Blender 5.3.1.
