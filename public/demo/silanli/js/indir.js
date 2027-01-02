// Metin ya da ikili veriyi dosya olarak indirir; hiçbir yere gönderilmez
export function indir(ad, veri, tur) {
  const url = URL.createObjectURL(new Blob([veri], { type: tur })), a = document.createElement('a');
  a.href = url; a.download = ad;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
