# Junta los fotogramas de capturas.cjs en presentacion/demo.gif
import glob, os, tempfile
from PIL import Image
aqui = os.path.dirname(os.path.abspath(__file__))
fotos = sorted(glob.glob(os.path.join(tempfile.gettempdir(), 'recetas-demo', 'f*.png')))
cuadros = [Image.open(f).convert('RGB').resize((300, 609), Image.LANCZOS) for f in fotos]
# Una sola paleta para todos: menos peso y sin parpadeos.
muestra = Image.new('RGB', (300 * 6, 609))
for i in range(6): muestra.paste(cuadros[i * (len(cuadros) - 1) // 5], (300 * i, 0))
paleta = muestra.quantize(96)
cuadros = [c.quantize(palette=paleta, dither=Image.Dither.NONE) for c in cuadros]
sale = os.path.join(aqui, '..', 'presentacion', 'demo.gif')
cuadros[0].save(sale, save_all=True, append_images=cuadros[1:], duration=140, loop=0, optimize=True)
print(len(cuadros), 'fotogramas,', os.path.getsize(sale) // 1024, 'KB')
