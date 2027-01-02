// Asıl betik yüklenemezse (bağlantı koptu, tarayıcı eski) kullanıcı bekleyip kalmasın
addEventListener('load', function () {
  setTimeout(function () {
    if (document.body.dataset.gor) return;
    document.documentElement.removeAttribute('data-dogrudan');
    var p = document.createElement('p');
    p.className = 'js-yok';
    p.setAttribute('role', 'alert');
    p.textContent = 'Sayfanın bir bölümü yüklenemedi. Bağlantınızı kontrol edip sayfayı yenileyin. Sürerse güncel bir tarayıcı deneyin.';
    document.body.prepend(p);
  }, 3000);
});
