# Correntino Trucho

[Conocé PYHARE](https://correntinotrucho.pages.dev/) · [Sitio alternativo](https://brunowsus.github.io/correntinotrucho/) · [Versiones del juego](https://github.com/BrunowsUS/pyhare-releases/releases)

PYHARE es un juego de terror y supervivencia inspirado en el folclore de Corrientes. Acá están los archivos del sitio. El juego se distribuye por separado.

## Mantenimiento

Desde la raíz, corré `python -m http.server 8080 --bind 127.0.0.1 --directory public`. Revisá los enlaces, el video y las capturas en pantallas chicas y grandes. La API consulta las versiones públicas de Windows. El sitio da prioridad a las versiones estables y reconoce las Alpha autorizadas por etiqueta y SHA-256. La distribución 1.0.1 ofrece un ZIP portátil y un instalador.

## Publicación

Usá un clon limpio. Revisá cada archivo de `public/` antes de actualizar los hashes con `LC_ALL=C find public -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum --binary > SHA256SUMS` en Linux. No incluyas credenciales, archivos de trabajo ni ejecutables.

1. Con el commit aprobado en main, obtené el SHA completo con `git rev-parse HEAD`. En Actions → Publicar sitio → Run workflow elegí main e ingresá ese SHA. GitHub Pages sirve únicamente public/.
2. Desde el mismo commit, corré `python deploy/package.py` con Python 3.11 o posterior. Subí únicamente `correntinotrucho.zip` a Cloudflare Pages → correntinotrucho → Production. El script verifica el manifiesto, configura la medición del dominio principal y limita el Worker al video.
3. Compará las dos páginas y verificá el teaser, la navegación y la API. El sitio principal es la URL canónica. Los dos despliegues son independientes. No actives una segunda medición automática.

Para volver atrás, usá Rollback en Cloudflare y revertí el cambio con un commit revisado en GitHub. Volvé a ejecutar el flujo con el nuevo SHA. Conservá el historial y verificá ambos sitios.
