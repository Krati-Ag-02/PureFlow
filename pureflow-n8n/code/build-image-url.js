// n8n Code node. Cloudinary gives a URL; Instagram needs a public JPEG, 1:1, so we ask Cloudinary to convert.
const up = $input.first().json;
const base = $('Build caption').first().json;
if (!up.secure_url) throw new Error('Cloudinary did not return secure_url: ' + JSON.stringify(up).slice(0, 150));
const imageUrl = up.secure_url.replace('/upload/', '/upload/c_fill,w_1080,h_1080,q_auto,f_jpg/').replace(/\.(png|webp|jpeg)$/i, '.jpg');
return [{ json: { ...base, imageUrl } }];
