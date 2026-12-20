const Image = require('@11ty/eleventy-img');
const getSize = require('image-size');

const urlPath = '/images/responsive/';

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
      const {webp} = await Image(input, {
        widths: [400, 800, 1200, 1600, 'auto'],
        formats: ['webp'],
        urlPath,
        outputDir: 'dist' + urlPath,
        sharpWebpOptions: {lossless: /\.png$/i.test(src)},
      });
      const source = document.createElement('source');
      source.setAttribute('type', 'image/webp');
      source.setAttribute('srcset', webp.map(variant => variant.srcset).join(', '));
      source.setAttribute('sizes', 'auto, (min-width: 900px) 850px, 100vw');

      media = document.createElement('picture');
      image.replaceWith(media);
      media.append(source, image);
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
