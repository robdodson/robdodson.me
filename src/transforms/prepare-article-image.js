const {statSync} = require('fs');
const Image = require('@11ty/eleventy-img');
const getSize = require('image-size');

const urlPath = '/images/responsive/';
const largePngThreshold = 512 * 1024;
const sizes = 'auto, (min-width: 900px) 850px, 100vw';

module.exports = async function prepareArticleImage(image) {
  const document = image.ownerDocument;
  const src = image.getAttribute('src');
  const existingPicture = image.closest('picture');
  let media = existingPicture || image;

  image.setAttribute('loading', 'lazy');

  if (src && src.startsWith('/') && !src.startsWith('//')) {
    const input = 'src' + src;
    const {width, height} = getSize(input);
    image.setAttribute('width', width);
    image.setAttribute('height', height);

    if (/\.(jpe?g|png)$/i.test(src) && !existingPicture && !image.hasAttribute('srcset')) {
      const isPng = /\.png$/i.test(src);
      const useAvif = isPng && statSync(input).size >= largePngThreshold;
      const formats = useAvif ? ['avif', 'webp'] : ['webp'];
      const variants = await Image(input, {
        widths: [400, 800, 1200, 1600, 'auto'],
        formats,
        urlPath,
        outputDir: 'dist' + urlPath,
        sharpWebpOptions: {lossless: isPng},
        ...(useAvif && {
          sharpAvifOptions: {quality: 84, chromaSubsampling: '4:4:4', effort: 2},
        }),
      });

      media = document.createElement('picture');
      image.replaceWith(media);
      for (const format of formats) {
        const source = document.createElement('source');
        source.setAttribute('type', `image/${format}`);
        source.setAttribute('srcset', variants[format].map(variant => variant.srcset).join(', '));
        source.setAttribute('sizes', sizes);
        media.append(source);
      }
      media.append(image);
    }
  }

  if (image.hasAttribute('title')) {
    const figure = document.createElement('figure');
    const caption = document.createElement('figcaption');
    caption.innerHTML = image.getAttribute('title');
    image.removeAttribute('title');
    media.replaceWith(figure);
    figure.append(media, caption);
  }
};
