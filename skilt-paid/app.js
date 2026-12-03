(function () {
'use strict';
// ===== BESTILLING – innstillinger for selgeren =====
const ORDER = {
  price: 199,          // kr per skilt, frakt inkludert
  magnetEach: 15,      // kr per magnet (tillegg); teip følger alltid med gratis
  web3formsKey: '52035f42-b120-4477-9e39-20d2ce78cae8',    // tilgangsnøkkel fra web3forms.com – bestillinger sendes automatisk til e-posten nøkkelen er laget for
  payLink: '',         // valgfritt: betalingslenke (Vipps/Stripe) som vises etter sending
};
// ===== STATISTIKK (GoatCounter, gratis, uten cookies) =====
// Lag konto på goatcounter.com og skriv koden din her, f.eks. 'esstariol' → https://esstariol.goatcounter.com
const STATS = { goatcounter: 'wasted' };
// ==================================================
function track(path, title) {
  try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title || path, event: true }); } catch (e) {}
}
(function initStats() {
  try {
    if (!STATS.goatcounter || !/github\.io$/.test(location.hostname)) return;   // teller bare på den publiserte siden
    const sc = document.createElement('script');
    sc.async = true; sc.src = 'https://gc.zgo.at/count.js';
    sc.setAttribute('data-goatcounter', 'https://' + STATS.goatcounter + '.goatcounter.com/count');
    sc.onload = () => { if (/[?&]qr\b/.test(location.search)) track('qr-skann', 'Kom fra QR-kode'); };
    document.head.appendChild(sc);
  } catch (e) {}
})();
const $ = id => document.getElementById(id);
const K = window.Skilt;

// ---------- Tekster ----------
const T = {
 no: {},
 ru: { title:'Генератор табличек Paid', subtitle:'Таблички на почтовый ящик для 3D-печати в два цвета', source:'Содержимое', tabText:'Текст', tabImage:'Картинка / SVG',
   font:'Шрифт', localFonts:'Шрифты с компьютера', uploadFont:'Загрузить шрифт', fontNote:'‹Кир› — шрифт с кириллицей; в остальных русские буквы берутся из Russo One. Свои шрифты сохраняются только в вашем браузере.',
   align:'Выравнивание', center:'По центру', left:'Влево', right:'Вправо', lineSpacing:'Межстрочный интервал', letterSpacing:'Межбуквенный интервал',
   chooseImage:'Выбрать картинку (PNG, JPG, SVG)', imageNote:'Тёмные области станут контуром. Совет: сделайте надпись в любом онлайн-генераторе, скачайте PNG и киньте сюда.',
   threshold:'Порог', invert:'Инвертировать (светлое станет контуром)', style:'Стиль', pClassic:'Классика', pGta:'Игровой', pSimple:'Простой', pSticker:'Наклейка',
   letterStyle:'Буквы', lsOutline:'Светлые с обводкой', lsSolid:'Тёмные, сплошные', outline:'Толщина обводки', double:'Двойная обводка', doubleGap:'Зазор', doubleW:'Внешняя линия',
   shapeH:'Форма и размер', shape:'Форма', shRect:'Прямоугольник', shContour:'По контуру текста', width:'Ширина, мм', corner:'Радиус углов', margin:'Поле вокруг текста', cmargin:'Кромка вокруг текста',
   frame:'Рамка', frameW:'Толщина рамки', frameGap:'Отступ от края', thick:'Толщина и крепление', baseH:'Основа, мм', reliefH:'Рельеф, мм', holes:'Крепление',
   hNone:'Без отверстий', hMag2:'2 магнита', hMag4:'4 магнита', hScrew:'2 отверстия под шурупы', hTape2:'2 квадрата скотча', holeD:'Отверстие Ø, мм', holeDepth:'Глубина, мм',
   magNote:'Магнит 5×3 мм: отверстие Ø 5,0 × 3,1 — плотно, запас по глубине под каплю клея. С буртиком: Ø 5,2 × 3,7, вход 4,7 (основа от 4,6 мм).', oMagAdd:'Положить магниты в заказ: {n} шт. (+{p} кр за табличку)', oTapeFree:'Двусторонний скотч кладём бесплатно.', oTotal:'Итого:', mSimple:'Просто', mAdv:'Расширенно', letterFill:'Цветные буквы (3-й цвет)', c3:'3 — буквы', comboWB:'Белая основа, чёрный текст', comboBW:'Чёрная основа, белый текст', dlZip:'Скачать архивом (.zip)', dlZipNote:'Внутри Claude браузер разрешает скачивать только архивы. На вашем сайте файлы скачиваются напрямую.', orderH:'Заказать печать', orderIntro:'Мы напечатаем табличку из погодостойкого ТПУ и отправим почтой. В один заказ можно добавить несколько разных табличек.', orderBtn:'Заказать печать этой таблички', cartH:'Ваш заказ', oSend:'Отправить заказ', oSending:'Отправляю…', oNotReady:'Приём заказов ещё не подключён.', oSendFail:'Не удалось отправить заказ. Проверьте интернет и попробуйте ещё раз.', doneH:'Спасибо за заказ!', doneTxt:'Мы получили заказ и пришлём вам письмо с оплатой и сроком изготовления.', newOrder:'Новый заказ', inclShip:'с доставкой', cartHint:'Нужна ещё табличка? Измените текст выше и снова нажмите «Заказать печать».', checkoutBtn:'Перейти к доставке', shipH:'Доставка', cartOpen:'Открыть', perPc:'кр/шт.', cartRemove:'Удалить', withMags:'с магнитами ({n} шт.)', withTape:'скотч в подарок', oQty:'Количество', oTerms:'Я понимаю, что таблички делаются по моему выбору, поэтому права на возврат нет.', oReview:'Проверить заказ', oRef:'Номер заказа:', oPay:'Оплатить', oMail:'Отправить заказ на e-mail', oCopy:'Скопировать заказ', codeTitle:'Открыть код заказа', codeLoad:'Загрузить табличку', priceNote:'за штуку, доставка включена', oCopied:'Скопировано.', oNoChannel:'Скопируйте заказ и отправьте продавцу.', oAfterMail:'Нажмите «Отправить заказ на e-mail» — откроется почта с готовым письмом.', oBlockImg:'Заказ возможен только для табличек из текста. Для своей картинки свяжитесь с продавцом.', oBlockFont:'Для заказа выберите встроенный шрифт — свой шрифт с компьютера продавец не получит.', oBlockSign:'Сначала соберите табличку.', codeOk:'Табличка загружена.', codeBad:'Код не распознан.', backH:'Обратная сторона — первый слой', backNote:'Печатается цветом 2 в первом слое сзади, зеркально — читается правильно, если смотреть сзади.', backTextOn:'Надпись сзади', backFrame:'Чёрная рамка по краю', backRecessLine:'Чёрная обводка вокруг ниш под скотч', backSize:'Высота букв, мм', backBold:'Жирнее линии', qrOn:'QR-код сзади', qrSize:'Размер, мм', qrEcc:'Коррекция ошибок', qrSide:'QR (вид сзади)', qrNote:'Чем короче ссылка, тем крупнее квадратики и надёжнее сканирование. Квадратики меньше 0,6 мм печатаются плохо.', backDepth:'Толщина, мм', vFront:'Спереди', vBack:'Сзади', hint3d:'Тяни мышью — вращать, колесо — масштаб, правая кнопка — сдвиг.', wBackFit:'Надпись/QR сзади не помещается целиком — уменьшите размер.', wBackTape:'Сзади нет места: ниша под скотч занимает середину. Выключите скотч или уменьшите надпись/QR.', wQrSmall:'Квадратики QR меньше 0,6 мм — увеличьте размер QR или сократите ссылку.', wQrLong:'Текст для QR слишком длинный.', wBackShrunk:'Надпись/QR сзади уменьшены, чтобы поместиться между креплениями.', tape:'Ниша под двусторонний скотч', tapeW:'Ширина скотча, мм', tapeDepth:'Глубина ниши, мм', tapeNote:'Делайте нишу на 0,2–0,3 мм мельче толщины скотча (скотч 1,05 → 0,8): скотч чуть выступает, и табличка ложится к стене почти вплотную. Ниша на 0,5 мм шире скотча.', wQrDropped:'QR-код сзади не помещается целиком на этой форме и убран.', wTapeSmall:'Ниши под скотч уменьшены до {w} × {h} мм под форму таблички — скотч нужно подрезать по размеру.', wTape:'Ниша под скотч не помещается — уменьшите ширину скотча или отступ отверстий, либо сделайте табличку выше.', lipD:'Вход Ø, мм', screwD:'Под шуруп Ø, мм', holeX:'Отступ от края',
   colors:'Цвета (превью):', c1:'1 — основа', c2:'2 — рельеф', swap:'Поменять', download:'Скачать', x3mf:'3MF — два цвета', x3mfS:'Bambu Studio, OrcaSlicer, Anycubic Slicer Next',
   xStepS:'Две части — при импорте отметьте «разделять на части»', xStl:'STL — один файл', xStlS:'Один цвет или смена прутка на паузе', xStl2:'STL — 2 файла', xStl2S:'Основа и рельеф отдельно',
   howTitle:'Как печатать', foot:'Шрифты из Google Fonts (SIL Open Font License), можно использовать свободно, в том числе коммерчески.', close:'Закрыть',
   size:'Размер', letterH:'Высота букв', parts:'Частей рельефа', wHole:'Отверстие выходит за край таблички — сдвиньте его.', wDepth:'Отверстие почти насквозь — уменьшите глубину или сделайте основу толще.',
   noLocal:'Этот браузер не умеет читать шрифты с компьютера. Используйте Chrome или Edge, либо «Загрузить шрифт».', builtIn:'Встроенные', mine:'Мои шрифты', search:'Поиск…', noImage:'Выберите картинку', empty:'Напишите текст',
   how:'<p><b>3MF</b> — откройте двойным щелчком. Основа назначена на пруток 1, рельеф на пруток 2. Зарядите светлый в слот 1, тёмный в слот 2.</p><p><b>STEP</b> — при импорте поставьте галочку «Разделять модель из нескольких тел на части» и назначьте частям рельефа пруток 2.</p><p><b>STL одним файлом</b> — печать одним цветом, или поставьте паузу/смену цвета на высоте основы.</p><p>Печатайте лицом вверх, без поддержек. Высота слоя 0,2 мм.</p>' },
 en: { title:'Sign generator Paid', subtitle:'Two-colour 3D-printable mailbox signs', source:'Content', tabText:'Text', tabImage:'Image / SVG', font:'Font', localFonts:'Fonts on this computer', uploadFont:'Upload font',
   fontNote:'‹Кир› = has Cyrillic; other fonts borrow Cyrillic letters from Russo One. Your own fonts are stored only in your browser.', align:'Alignment', center:'Centre', left:'Left', right:'Right', lineSpacing:'Line spacing', letterSpacing:'Letter spacing',
   chooseImage:'Choose image (PNG, JPG, SVG)', imageNote:'Dark areas become the outline. Tip: make text in any online generator, download a PNG and drop it here.', threshold:'Threshold', invert:'Invert (light becomes outline)',
   style:'Style', pClassic:'Classic', pGta:'Game style', pSimple:'Simple', pSticker:'Sticker', letterStyle:'Letters', lsOutline:'Light with outline', lsSolid:'Dark, solid', outline:'Outline width',
   double:'Double outline', doubleGap:'Gap', doubleW:'Outer line', shapeH:'Shape and size', shape:'Shape', shRect:'Rectangle', shContour:'Follows text', width:'Width, mm', corner:'Corner radius',
   margin:'Space around text', cmargin:'Edge around text', frame:'Frame', frameW:'Frame width', frameGap:'Inset from edge', thick:'Thickness and mounting', baseH:'Plate, mm', reliefH:'Relief, mm',
   holes:'Mounting', hNone:'No holes', hMag2:'2 magnets', hMag4:'4 magnets', hScrew:'2 screw holes', hTape2:'2 tape squares', holeD:'Hole Ø, mm', holeDepth:'Hole depth, mm', magNote:'5×3 mm magnet: hole Ø 5.0 × 3.1 – snug, with room for a drop of glue. With lip: Ø 5.2 × 3.7, opening 4.7 (plate 4.6 mm+).', oMagAdd:'Include magnets: {n} pcs (+{p} kr per sign)', oTapeFree:'Double-sided tape is included free.', oTotal:'Total:', mSimple:'Simple', mAdv:'Advanced', letterFill:'Coloured letters (3rd colour)', c3:'3 – letters', comboWB:'White plate, black text', comboBW:'Black plate, white text', dlZip:'Download as archive (.zip)', dlZipNote:'Inside Claude only archives can be downloaded. On your own website files download directly.', orderH:'Order printing', orderIntro:'We print the sign in weather-resistant TPU and send it by post. You can add several different signs to one order.', orderBtn:'Order printing of this sign', cartH:'Your order', oSend:'Send order', oSending:'Sending…', oNotReady:'Ordering is not connected yet.', oSendFail:'Could not send the order. Check your connection and try again.', doneH:'Thank you for your order!', doneTxt:'We have received your order and will e-mail you about payment and delivery time.', newOrder:'New order', inclShip:'incl. shipping', cartHint:'Need another sign? Change the text above and press “Order printing” again.', checkoutBtn:'Continue to delivery', shipH:'Delivery', cartOpen:'Open', perPc:'kr each', cartRemove:'Remove', withMags:'with magnets ({n} pcs)', withTape:'tape included', oQty:'Quantity', oTerms:'I understand the signs are made to my choices, so there is no right of withdrawal.', oReview:'Review order', oRef:'Order number:', oPay:'Pay', oMail:'Send order by e-mail', oCopy:'Copy order', codeTitle:'Open an order code', codeLoad:'Load sign', priceNote:'each, shipping included', oCopied:'Copied.', oNoChannel:'Copy the order and send it to the seller.', oAfterMail:'Press “Send order by e-mail” – your mail app opens with the message ready.', oBlockImg:'Orders are only possible for text signs. For your own image, contact the seller.', oBlockFont:'Choose a built-in font to order – the seller cannot receive a font from your computer.', oBlockSign:'Build a sign first.', codeOk:'Sign loaded.', codeBad:'Code not recognised.', backH:'Back – first layer', backNote:'Printed in colour 2 in the first layer on the back, mirrored so it reads correctly from behind.', backTextOn:'Text on the back', backFrame:'Black frame along the edge', backRecessLine:'Black line around the tape recesses', backSize:'Letter height, mm', backBold:'Bolder lines', qrOn:'QR code on the back', qrSize:'Size, mm', qrEcc:'Error correction', qrSide:'QR position (seen from back)', qrNote:'Shorter text gives bigger modules and safer scanning. Modules under 0.6 mm print poorly.', backDepth:'Thickness, mm', vFront:'Front', vBack:'Back', hint3d:'Drag to rotate, scroll to zoom, right-drag to pan.', wBackFit:'Back text/QR does not fully fit – make it smaller.', wBackTape:'No room on the back: the tape recess takes the middle. Turn off tape or shrink the text/QR.', wQrSmall:'QR modules are under 0.6 mm – make the QR bigger or the link shorter.', wQrLong:'QR text is too long.', wBackShrunk:'Back text/QR was scaled down to fit between the mounts.', tape:'Recess for double-sided tape', tapeW:'Tape width, mm', tapeDepth:'Recess depth, mm', tapeNote:'Make the recess 0.2–0.3 mm shallower than the tape (1.05 tape → 0.8) so the tape sticks out slightly and the sign sits almost flush. The recess is 0.5 mm wider than the tape.', wQrDropped:'The back QR code does not fit this shape and was left out.', wTapeSmall:'Tape recesses reduced to {w} × {h} mm to fit the sign shape – cut the tape to size.', wTape:'The tape recess does not fit – reduce tape width or hole distance, or make the sign taller.', lipD:'Opening Ø, mm',
   screwD:'Screw hole Ø, mm', holeX:'Distance from edge', colors:'Colours (preview):', c1:'1 – plate', c2:'2 – relief', swap:'Swap', download:'Download', x3mf:'3MF – two colours',
   x3mfS:'Bambu Studio, OrcaSlicer, Anycubic Slicer Next', xStepS:'Two parts – tick "split into parts" on import', xStl:'STL – one file', xStlS:'One colour, or filament change on pause',
   xStl2:'STL – 2 files', xStl2S:'Plate and relief separately', howTitle:'How to print', foot:'Fonts are from Google Fonts (SIL Open Font License) and free to use, including commercially.', close:'Close',
   size:'Size', letterH:'Letter height', parts:'Relief parts', wHole:'A hole falls outside the plate – move it.', wDepth:'Hole almost goes through – reduce depth or make the plate thicker.',
   noLocal:'This browser cannot read installed fonts. Use Chrome or Edge, or "Upload font".', builtIn:'Built-in', mine:'My fonts', search:'Search…', noImage:'Choose an image', empty:'Type some text',
   how:'<p><b>3MF</b> – open with a double click. The plate is set to filament 1 and the relief to filament 2.</p><p><b>STEP</b> – on import tick "split multi-body model into parts", then set the relief parts to filament 2.</p><p><b>Single STL</b> – print in one colour, or add a pause/colour change at the plate height.</p><p>Print face up, no supports, 0.2 mm layers.</p>' },
};
T.uk = {"title": "Генератор табличок Paid", "subtitle": "Таблички на поштову скриньку для 3D-друку у два кольори", "source": "Вміст", "tabText": "Текст", "tabImage": "Картинка / SVG", "font": "Шрифт", "localFonts": "Шрифти з комп'ютера", "uploadFont": "Завантажити шрифт", "fontNote": "‹Кир› — шрифт із кирилицею; в інших кириличні літери беруться з Russo One. Ваші шрифти зберігаються лише у вашому браузері.", "align": "Вирівнювання", "center": "По центру", "left": "Ліворуч", "right": "Праворуч", "lineSpacing": "Міжрядковий інтервал", "letterSpacing": "Міжлітерний інтервал", "chooseImage": "Вибрати картинку (PNG, JPG, SVG)", "imageNote": "Темні області стануть контуром. Порада: зробіть напис у будь-якому онлайн-генераторі, завантажте PNG і киньте сюди.", "threshold": "Поріг", "invert": "Інвертувати (світле стане контуром)", "style": "Стиль", "pClassic": "Класика", "pGta": "Ігровий", "pSimple": "Простий", "pSticker": "Наліпка", "letterStyle": "Літери", "lsOutline": "Світлі з обведенням", "lsSolid": "Темні, суцільні", "outline": "Товщина обведення", "double": "Подвійне обведення", "doubleGap": "Зазор", "doubleW": "Зовнішня лінія", "shapeH": "Форма і розмір", "shape": "Форма", "shRect": "Прямокутник", "shContour": "За контуром тексту", "width": "Ширина, мм", "corner": "Радіус кутів", "margin": "Поле навколо тексту", "cmargin": "Край навколо тексту", "frame": "Рамка", "frameW": "Товщина рамки", "frameGap": "Відступ від краю", "thick": "Товщина і кріплення", "baseH": "Основа, мм", "reliefH": "Рельєф, мм", "holes": "Кріплення", "hNone": "Без отворів", "hMag2": "2 магніти", "hMag4": "4 магніти", "hScrew": "2 отвори під шурупи", "hTape2": "2 квадрати скотчу", "holeD": "Отвір Ø, мм", "holeDepth": "Глибина, мм", "magNote": "Магніт 5×3 мм: отвір Ø 5,0 × 3,1 — щільно, запас по глибині під краплю клею. З буртиком: Ø 5,2 × 3,7, вхід 4,7 (основа від 4,6 мм).", "oMagAdd": "Покласти магніти в замовлення: {n} шт. (+{p} кр за табличку)", "oTapeFree": "Двосторонній скотч кладемо безкоштовно.", "oTotal": "Разом:", "mSimple": "Просто", "mAdv": "Розширено", "letterFill": "Кольорові літери (3-й колір)", "c3": "3 — літери", "comboWB": "Біла основа, чорний текст", "comboBW": "Чорна основа, білий текст", "dlZip": "Завантажити архівом (.zip)", "dlZipNote": "Усередині Claude браузер дозволяє завантажувати лише архіви. На вашому сайті файли завантажуються напряму.", "orderH": "Замовити друк", "orderIntro": "Ми надрукуємо табличку з погодостійкого ТПУ і надішлемо поштою. В одне замовлення можна додати кілька різних табличок.", "orderBtn": "Замовити друк цієї таблички", "cartH": "Ваше замовлення", "oSend": "Надіслати замовлення", "oSending": "Надсилаю…", "oNotReady": "Приймання замовлень ще не підключене.", "oSendFail": "Не вдалося надіслати замовлення. Перевірте інтернет і спробуйте ще раз.", "doneH": "Дякуємо за замовлення!", "doneTxt": "Ми отримали замовлення і надішлемо вам лист з оплатою та терміном виготовлення.", "newOrder": "Нове замовлення", "inclShip": "з доставкою", "cartHint": "Потрібна ще табличка? Змініть текст вище і знову натисніть «Замовити друк».", "checkoutBtn": "Перейти до доставки", "shipH": "Доставка", "cartOpen": "Відкрити", "perPc": "кр/шт.", "cartRemove": "Видалити", "withMags": "з магнітами ({n} шт.)", "withTape": "скотч у подарунок", "oQty": "Кількість", "oTerms": "Я розумію, що таблички виготовляються за моїм вибором, тому права на повернення немає.", "oReview": "Перевірити замовлення", "oRef": "Номер замовлення:", "oPay": "Оплатити", "oMail": "Надіслати замовлення на e-mail", "oCopy": "Скопіювати замовлення", "codeTitle": "Відкрити код замовлення", "codeLoad": "Завантажити табличку", "priceNote": "за штуку, доставку включено", "oCopied": "Скопійовано.", "oNoChannel": "Скопіюйте замовлення і надішліть продавцю.", "oAfterMail": "Натисніть «Надіслати замовлення на e-mail» — відкриється пошта з готовим листом.", "oBlockImg": "Замовлення можливе лише для табличок із тексту. Для своєї картинки зв'яжіться з продавцем.", "oBlockFont": "Для замовлення виберіть вбудований шрифт — свій шрифт із комп'ютера продавець не отримає.", "oBlockSign": "Спочатку створіть табличку.", "codeOk": "Табличку завантажено.", "codeBad": "Код не розпізнано.", "backH": "Зворотний бік — перший шар", "backNote": "Друкується кольором 2 у першому шарі ззаду, дзеркально — читається правильно, якщо дивитися ззаду.", "backTextOn": "Напис ззаду", "backFrame": "Чорна рамка по краю", "backRecessLine": "Чорне обведення навколо ніш під скотч", "backSize": "Висота літер, мм", "backBold": "Товщі лінії", "qrOn": "QR-код ззаду", "qrSize": "Розмір, мм", "qrEcc": "Корекція помилок", "qrSide": "QR (вигляд ззаду)", "qrNote": "Чим коротше посилання, тим більші квадратики й надійніше сканування. Квадратики менші за 0,6 мм друкуються погано.", "backDepth": "Товщина, мм", "vFront": "Спереду", "vBack": "Ззаду", "hint3d": "Тягніть мишею — обертати, коліщатко — масштаб, права кнопка — зсув.", "wBackFit": "Напис/QR ззаду не вміщується повністю — зменште розмір.", "wBackTape": "Ззаду немає місця: ніша під скотч займає середину. Вимкніть скотч або зменште напис/QR.", "wQrSmall": "Квадратики QR менші за 0,6 мм — збільште розмір QR або скоротіть посилання.", "wQrLong": "Текст для QR задовгий.", "wBackShrunk": "Напис/QR ззаду зменшено, щоб вміститися між кріпленнями.", "tape": "Ніша під двосторонній скотч", "tapeW": "Ширина скотчу, мм", "tapeDepth": "Глибина ніші, мм", "tapeNote": "Робіть нішу на 0,2–0,3 мм мілкішою за товщину скотчу (скотч 1,05 → 0,8): скотч трохи виступає, і табличка лягає до стіни майже впритул. Ніша на 0,5 мм ширша за скотч.", "wQrDropped": "QR-код ззаду не вміщується повністю на цій формі і прибраний.", "wTapeSmall": "Ніші під скотч зменшено до {w} × {h} мм під форму таблички — скотч потрібно підрізати за розміром.", "wTape": "Ніша під скотч не вміщується — зменште ширину скотчу або відступ отворів, або зробіть табличку вищою.", "lipD": "Вхід Ø, мм", "screwD": "Під шуруп Ø, мм", "holeX": "Відступ від краю", "colors": "Кольори (прев'ю):", "c1": "1 — основа", "c2": "2 — рельєф", "swap": "Поміняти", "download": "Завантажити", "x3mf": "3MF — два кольори", "x3mfS": "Bambu Studio, OrcaSlicer, Anycubic Slicer Next", "xStepS": "Дві частини — під час імпорту позначте «розділяти на частини»", "xStl": "STL — один файл", "xStlS": "Один колір або зміна прутка на паузі", "xStl2": "STL — 2 файли", "xStl2S": "Основа і рельєф окремо", "howTitle": "Як друкувати", "foot": "Шрифти з Google Fonts (SIL Open Font License), можна використовувати вільно, зокрема комерційно.", "close": "Закрити", "size": "Розмір", "letterH": "Висота літер", "parts": "Частин рельєфу", "wHole": "Отвір виходить за край таблички — посуньте його.", "wDepth": "Отвір майже наскрізний — зменште глибину або зробіть основу товщою.", "noLocal": "Цей браузер не вміє читати шрифти з комп'ютера. Використовуйте Chrome або Edge, або «Завантажити шрифт».", "builtIn": "Вбудовані", "mine": "Мої шрифти", "search": "Пошук…", "noImage": "Виберіть картинку", "empty": "Напишіть текст", "how": "<p><b>3MF</b> — відкрийте подвійним клацанням. Основа призначена на пруток 1, рельєф на пруток 2. Заправте світлий у слот 1, темний у слот 2.</p><p><b>STEP</b> — під час імпорту поставте галочку «Розділяти модель із кількох тіл на частини» і призначте частинам рельєфу пруток 2.</p><p><b>STL одним файлом</b> — друк одним кольором, або поставте паузу/зміну кольору на висоті основи.</p><p>Друкуйте лицем догори, без підтримок. Висота шару 0,2 мм.</p>"};
const NO_ONLY = {
  no: { oOnlySite: 'Bestillinger kan bare sendes fra nettsiden: {url}', magN: 'Magneter per skilt', wBridge: 'Merk: taket i teipnisjen ({w} mm bred) skrives ut som en bro over luft og kan henge litt ned. Det skjules av teipen, men for et penere resultat kan du slå på støtte på byggeplaten eller gjøre nisjen smalere.', shipNo: '🇳🇴 Vi sender innenfor Norge. Bor du i et annet land? Skriv til 7lpi6w3bj@mozmail.com, så avtaler vi frakt.', zipErr: 'Norsk postnummer: 4 siffer.', phoneErr: 'Norsk telefonnummer: 8 siffer (f.eks. 912 34 567).' },
  en: { oOnlySite: 'Orders can only be sent from the website: {url}', magN: 'Magnets per sign', wBridge: 'Note: the ceiling of the tape recess ({w} mm wide) is printed as a bridge over air and may sag a little. The tape hides it, but for a cleaner result turn on supports (build plate only) or make the recess narrower.', shipNo: '🇳🇴 We ship within Norway. Living in another country? Email 7lpi6w3bj@mozmail.com and we will agree on shipping.', zipErr: 'Norwegian postcode: 4 digits.', phoneErr: 'Norwegian phone number: 8 digits (e.g. 912 34 567).' },
  ru: { oOnlySite: 'Заказ можно отправить только с сайта: {url}', magN: 'Магнитов на табличку', wBridge: 'Внимание: потолок ниши под скотч ({w} мм в ширину) печатается мостом по воздуху и может немного провиснуть. Скотч это скроет, но для аккуратной печати включите поддержки (только от стола) или сделайте нишу уже.', shipNo: '🇳🇴 Доставляем по Норвегии. Живёте в другой стране? Напишите на 7lpi6w3bj@mozmail.com — договоримся о доставке.', zipErr: 'Норвежский индекс: 4 цифры.', phoneErr: 'Норвежский номер телефона: 8 цифр (например, 912 34 567).' },
  uk: { oOnlySite: 'Замовлення можна надіслати лише із сайту: {url}', magN: 'Магнітів на табличку', wBridge: 'Увага: стеля ніші під скотч ({w} мм завширшки) друкується мостом у повітрі й може трохи провиснути. Скотч це сховає, але для акуратного друку увімкніть підтримки (лише від столу) або зробіть нішу вужчою.', shipNo: '🇳🇴 Доставляємо по Норвегії. Живете в іншій країні? Напишіть на 7lpi6w3bj@mozmail.com — домовимося про доставку.', zipErr: 'Норвезький індекс: 4 цифри.', phoneErr: 'Норвезький номер телефону: 8 цифр (наприклад, 912 34 567).' },
};
for (const l of ['en', 'ru', 'uk']) Object.assign(T[l], NO_ONLY[l]);
const NO = { oSending:'Sender…', oNotReady:'Bestilling er ikke koblet til ennå.', oSendFail:'Kunne ikke sende bestillingen. Sjekk nettet og prøv igjen.', withMags:'med magneter ({n} stk)', withTape:'teip følger med', cartOpen:'Åpne', perPc:'kr/stk', cartRemove:'Fjern', oMagAdd:'Legg ved magneter: {n} stk (+{p} kr per skilt)', oTapeFree:'Dobbeltsidig teip følger med gratis.', priceNote:'per skilt, frakt inkludert', oCopied:'Kopiert.', oNoChannel:'Kopier bestillingen og send den til selgeren.', oAfterMail:'Trykk «Send bestillingen på e-post» – e-postprogrammet åpnes med ferdig melding.', oBlockImg:'Bestilling går bare for skilt med tekst. For eget bilde, kontakt selgeren.', oBlockFont:'Velg en innebygd font for å bestille – selgeren får ikke fonten fra din datamaskin.', oBlockSign:'Lag et skilt først.', codeOk:'Skiltet er lastet inn.', codeBad:'Koden ble ikke gjenkjent.', wBackShrunk:'Tekst/QR på baksiden er forminsket for å passe mellom festene.', wBackFit:'Teksten/QR på baksiden får ikke plass – gjør den mindre.', wBackTape:'Ikke plass bak: teipnisjen tar midten. Slå av teip eller gjør tekst/QR mindre.', wQrSmall:'QR-rutene er under 0,6 mm – gjør QR større eller lenken kortere.', wQrLong:'QR-teksten er for lang.', wTape:'Teipnisjen får ikke plass – reduser teipbredden eller hullavstanden, eller gjør skiltet høyere.', size:'Størrelse', letterH:'Bokstavhøyde', parts:'Relieffdeler', wHole:'Et hull havner utenfor platen – flytt det.', wDepth:'Hullet går nesten gjennom – reduser dybden eller gjør platen tykkere.',
  noLocal:'Denne nettleseren kan ikke lese installerte fonter. Bruk Chrome eller Edge, eller «Last opp font».', builtIn:'Innebygde', mine:'Mine fonter', search:'Søk…', noImage:'Velg et bilde', empty:'Skriv inn tekst',
  how:'<p><b>3MF</b> – åpne med dobbeltklikk. Platen er satt til filament 1 og relieffet til filament 2.</p><p><b>STEP</b> – ved import, kryss av for å dele modell med flere legemer i deler, og sett relieffdelene til filament 2.</p><p><b>STL, én fil</b> – skriv ut i én farge, eller legg inn pause/fargebytte i platehøyden.</p><p>Skriv ut med forsiden opp, uten support, 0,2 mm lag.</p>' };
let lang = 'no';
document.querySelectorAll('[data-t]').forEach(el => { T.no[el.dataset.t] = el.textContent; });
Object.assign(T.no, NO, NO_ONLY.no);
const t = k => (T[lang] && T[lang][k]) || T.no[k] || k;
const GTA_NOTE = {
  en: '🎮 Want it to look 100% like GTA? Download the free <a href="https://typodermicfonts.com/pricedown/" target="_blank" rel="noopener">Pricedown</a> font, switch to <b>Advanced</b> and use <b>Upload font</b>. Signs with your own font can be downloaded, but not ordered.',
  no: '🎮 Vil du ha det 100 % som i GTA? Last ned den gratis fonten <a href="https://typodermicfonts.com/pricedown/" target="_blank" rel="noopener">Pricedown</a>, bytt til <b>Avansert</b> og bruk <b>Last opp font</b>. Skilt med egen font kan lastes ned, men ikke bestilles.',
  ru: '🎮 Хотите 100% как в GTA? Скачайте бесплатный шрифт <a href="https://typodermicfonts.com/pricedown/" target="_blank" rel="noopener">Pricedown</a>, переключитесь в режим <b>Расширенно</b> и нажмите <b>Загрузить шрифт</b>. Табличку со своим шрифтом можно скачать, но не заказать.',
  uk: '🎮 Хочете 100% як у GTA? Завантажте безкоштовний шрифт <a href="https://typodermicfonts.com/pricedown/" target="_blank" rel="noopener">Pricedown</a>, перейдіть у режим <b>Розширено</b> і натисніть <b>Завантажити шрифт</b>. Табличку з власним шрифтом можна завантажити, але не замовити.',
};
const BACK_TXT = { no: 'Lag ditt eget skilt', en: 'Make your own sign', ru: 'Сделай свою табличку', uk: 'Зроби свою табличку' };
let lockBack = false;   // true når et bestilt design er lastet inn – da skal bakteksten ikke byttes med språket
function backTextLang() {   // standardteksten bak følger språket, med mindre brukeren har skrevet sin egen
  if (typeof state === 'undefined' || lockBack) return;
  const defs = Object.values(BACK_TXT);
  if (!state.backText || defs.includes(state.backText)) { state.backText = BACK_TXT[lang] || BACK_TXT.en; const el = $('backText'); if (el) el.value = state.backText; try { save(); } catch (e) {} }
}
function applyLang() {
  document.documentElement.lang = lang;
  backTextLang();
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  $('how').innerHTML = t('how'); $('gtaNote').innerHTML = GTA_NOTE[lang] || GTA_NOTE.en; $('fontSearch').placeholder = t('search');
  fillFontSelect(); if (typeof orderLang === 'function') orderLang(); render();
}

// ---------- Lagring ----------
const store = { get(k, d) { try { const v = localStorage.getItem('skiltpaid.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
                set(k, v) { try { localStorage.setItem('skiltpaid.' + k, JSON.stringify(v)); } catch (e) {} } };
function idb() { return new Promise((res, rej) => { try { const r = indexedDB.open('skiltgen', 1); r.onupgradeneeded = () => r.result.createObjectStore('fonts'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
async function idbPut(name, buf) { try { const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('fonts', 'readwrite'); tx.objectStore('fonts').put(buf, name); tx.oncomplete = res; tx.onerror = rej; }); } catch (e) {} }
async function idbAll() { try { const db = await idb(); return await new Promise((res) => { const out = []; const tx = db.transaction('fonts'); const c = tx.objectStore('fonts').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } else res(out); }; c.onerror = () => res(out); }); } catch (e) { return []; } }

// ---------- Fonter ----------
const BUILTIN = [['russo-one', 'Russo One ‹Кир›'], ['black-ops-one', 'Black Ops One'], ['bungee', 'Bungee'], ['passion-one', 'Passion One'], ['squada-one', 'Squada One'],
  ['bowlby-one', 'Bowlby One'], ['anton', 'Anton'], ['titan-one', 'Titan One'], ['days-one', 'Days One ‹Кир›'], ['alfa-slab-one', 'Alfa Slab One'], ['lilita-one', 'Lilita One'],
  ['bebas-neue', 'Bebas Neue'], ['rubik-mono-one', 'Rubik Mono One ‹Кир›'],
  ['dancing-script', 'Dancing Script'], ['pacifico', 'Pacifico ‹Кир›'], ['caveat', 'Caveat ‹Кир›'], ['great-vibes', 'Great Vibes ‹Кир›']];
const fonts = new Map();      // key -> opentype.Font
const custom = [];            // [key, name]
async function loadFont(key) {
  if (fonts.has(key)) return fonts.get(key);
  let buf;
  if (key.startsWith('b:')) buf = await (await fetch('fonts/' + key.slice(2) + '.ttf')).arrayBuffer();
  else { const all = await idbAll(); const f = all.find(a => a[0] === key.slice(2)); if (!f) throw new Error('font'); buf = f[1]; }
  const f = opentype.parse(buf); fonts.set(key, f); return f;
}
function fillFontSelect() {
  for (const [id, key, def] of [['font', 'font', 'b:russo-one'], ['backFont', 'backFont', 'b:dancing-script']]) {
    const sel = $(id), cur = state[key]; sel.innerHTML = '';
    const g1 = document.createElement('optgroup'); g1.label = t('builtIn');
    for (const [k, n] of BUILTIN) g1.appendChild(new Option(n, 'b:' + k));
    sel.appendChild(g1);
    if (custom.length) { const g2 = document.createElement('optgroup'); g2.label = t('mine'); for (const [k, n] of custom) g2.appendChild(new Option(n, 'c:' + k)); sel.appendChild(g2); }
    sel.value = cur; if (sel.value !== cur) { sel.value = def; state[key] = def; }
  }
}
async function addCustomFont(name, buf) {
  try { opentype.parse(buf); } catch (e) { note('Font?'); return; }
  await idbPut(name, buf); fonts.delete('c:' + name);
  if (!custom.find(c => c[0] === name)) custom.push([name, name]);
  state.font = 'c:' + name; fillFontSelect(); save(); rebuild();
}

// ---------- Tilstand ----------
const PRESETS = {
  classic: { shape: 'rect', frame: true, letterStyle: 'outline', outline: 1.3, double: false, corner: 6, margin: 3, frameW: 2, frameGap: 2 },
  gta: { shape: 'contour', frame: false, letterStyle: 'outline', outline: 1.8, double: true, doubleGap: 0.8, doubleW: 1.0, contourMargin: 1.5 },
  simple: { shape: 'rect', frame: true, letterStyle: 'solid', double: false, corner: 4, margin: 3, frameW: 1.6, frameGap: 2 },
  sticker: { shape: 'contour', frame: false, letterStyle: 'solid', double: true, doubleGap: 1.0, doubleW: 1.2, contourMargin: 1.5 },
};
const state = Object.assign({}, K.DEFAULTS, { shape: 'contour', frame: false, letterStyle: 'outline', outline: 1.8, double: true, doubleGap: 0.8, doubleW: 1.0, contourMargin: 1.5, letterFill: true, src: 'text', view: '3d', mode: 'simple', font: 'b:russo-one', backFont: 'b:dancing-script', backTextOn: true, qrOn: true, backText: 'Lag ditt eget skilt', qrText: 'https://esstariolai.github.io/skilt-paid/?qr', text: 'Ola Nordmann\nOsloveien 555', threshold: 128, invert: false, c1: '#ffffff', c2: '#151515', c3: '#d81e1e' }, store.get('state', {}));
if (!('mode' in store.get('state', {}))) Object.assign(state, { mode: 'simple', backTextOn: true, qrOn: true, backText: state.backText && state.backText !== K.DEFAULTS.backText ? state.backText : 'Lag ditt eget skilt', qrText: state.qrText && state.qrText !== 'https://' ? state.qrText : 'https://esstariolai.github.io/skilt-paid/?qr' });
if (store.get('holesV', 0) < 3) { Object.assign(state, { holeD: K.DEFAULTS.holeD, holeDepth: K.DEFAULTS.holeDepth, baseH: K.DEFAULTS.baseH, holeLip: K.DEFAULTS.holeLip, lipD: K.DEFAULTS.lipD }); store.set('holesV', 3); }
const save = () => { const s = Object.assign({}, state); store.set('state', s); };
const NUM = ['lineSpacing', 'letterSpacing', 'outline', 'doubleGap', 'doubleW', 'width', 'corner', 'margin', 'contourMargin', 'frameW', 'frameGap', 'baseH', 'reliefH', 'holeD', 'holeDepth', 'screwD', 'holeX', 'threshold', 'tapeW', 'tapeDepth', 'backSize', 'backBold', 'qrSize', 'backDepth'];
const BOOL = ['double', 'frame', 'invert', 'tape', 'backTextOn', 'qrOn', 'backFrame', 'backRecessLine', 'letterFill'];
const SEL = ['align', 'letterStyle', 'shape', 'holes', 'font', 'backFont', 'qrEcc', 'qrSide'];
function syncInputs() {
  $('lines').value = state.text; $('backText').value = state.backText; $('qrText').value = state.qrText;
  for (const k of NUM) { const el = $(k); if (!el) continue; el.value = state[k]; const o = el.parentElement.querySelector('output'); if (o) o.textContent = fmt(state[k], k); }
  for (const k of BOOL) $(k).checked = !!state[k];
  for (const k of SEL) $(k).value = state[k];
  $('c1').value = state.c1; $('c2').value = state.c2; $('c3').value = state.c3;
  visibility();
}
const fmt = (v, k) => k === 'qrSize' ? v + ' mm' : k === 'backBold' ? (+v).toFixed(2) : k === 'holeX' ? Math.round(v * 100) + ' %' : k === 'letterSpacing' ? (+v).toFixed(2) : k === 'threshold' ? v : (+v).toFixed(k === 'lineSpacing' ? 2 : 1);
function visibility() {
  document.body.classList.toggle('simple', state.mode === 'simple');
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode));
  if (state.mode === 'simple' && state.src !== 'text') state.src = 'text';
  const rect = state.shape === 'rect';
  $('rowCorner').classList.toggle('hide', !rect); $('rowMargin').classList.toggle('hide', !rect); $('rowCMargin').classList.toggle('hide', rect);
  $('frameBox').classList.toggle('hide', !state.frame); $('doubleBox').classList.toggle('hide', !state.double);
  $('outline').closest('label').classList.toggle('hide', state.letterStyle !== 'outline');
  $('fillRow').classList.toggle('hide', state.letterStyle !== 'outline' && state.src !== 'image');
  const mag = state.holes === 'magnet2' || state.holes === 'magnet4';
  $('magBox').classList.toggle('hide', !mag); $('screwBox').classList.toggle('hide', state.holes !== 'screw2'); $('rowHoleX').classList.toggle('hide', state.holes === 'none' || state.holes === 'tape2'); $('backTextBox').classList.toggle('hide', !state.backTextOn); $('qrBox').classList.toggle('hide', !state.qrOn);
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === state.view));
  $('cv').classList.toggle('hide', state.view === '3d'); $('v3').classList.toggle('hide', state.view !== '3d'); $('hint3d').classList.toggle('hide', state.view !== '3d'); $('tapeBox').classList.toggle('hide', !(state.tape || state.holes === 'tape2')); $('rowTape').classList.toggle('hide', state.holes === 'tape2');
  $('srcText').classList.toggle('hide', state.src !== 'text'); $('srcImage').classList.toggle('hide', state.src !== 'image');
  document.querySelectorAll('[data-src]').forEach(b => b.classList.toggle('on', b.dataset.src === state.src));
}
function bind() {
  $('lines').addEventListener('input', e => { state.text = e.target.value; changed(); });
  $('backText').addEventListener('input', e => { state.backText = e.target.value; changed(); });
  $('qrText').addEventListener('input', e => { state.qrText = e.target.value; changed(); });
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { state.view = b.dataset.view; visibility(); save(); render(); });
  for (const k of NUM) { const el = $(k); if (!el) continue; el.addEventListener('input', () => { const v = parseFloat(el.value); if (!isNaN(v)) state[k] = v; const o = el.parentElement.querySelector('output'); if (o) o.textContent = fmt(state[k], k); if (k === 'threshold') imageChanged(); else changed(); }); }
  for (const k of BOOL) $(k).addEventListener('change', e => { state[k] = e.target.checked; if (k === 'invert') imageChanged(); else changed(); });
  for (const k of SEL) $(k).addEventListener('change', e => { state[k] = e.target.value; changed(); });
  document.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { state.src = b.dataset.src; changed(); });
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Object.assign(state, PRESETS[b.dataset.p]); syncInputs(); changed(); });
  $('c1').oninput = e => { state.c1 = e.target.value; save(); render(); };
  $('c2').oninput = e => { state.c2 = e.target.value; save(); render(); };
  $('c3').oninput = e => { state.c3 = e.target.value; save(); render(); };
  $('swap').onclick = () => { [state.c1, state.c2] = [state.c2, state.c1]; syncInputs(); save(); render(); };
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set('lang', lang); applyLang(); });
  $('fontFile').onchange = async e => { const f = e.target.files[0]; if (f) await addCustomFont(f.name.replace(/\.[^.]+$/, ''), await f.arrayBuffer()); e.target.value = ''; };
  $('btnLocalFonts').onclick = openLocalFonts;
  $('fontClose').onclick = () => $('fontModal').classList.add('hide');
  $('imgFile').onchange = e => { const f = e.target.files[0]; if (f) loadImage(f); e.target.value = ''; };
  document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => doExport(b.dataset.x));
  // slipp bilde på forhåndsvisningen
  const st = document.querySelector('.stage');
  st.addEventListener('dragover', e => e.preventDefault());
  st.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (!f) return; if (/\.(ttf|otf|woff)$/i.test(f.name)) f.arrayBuffer().then(b => addCustomFont(f.name.replace(/\.[^.]+$/, ''), b)); else { state.src = 'image'; loadImage(f); } });
}
let timer = null;
function changed() { visibility(); save(); clearTimeout(timer); timer = setTimeout(rebuild, 120); }

// ---------- Datamaskinens fonter (Chrome/Edge) ----------
let localList = null;
async function openLocalFonts() {
  if (!window.queryLocalFonts) { note(t('noLocal')); return; }
  try { localList = localList || await window.queryLocalFonts(); } catch (e) { note(t('noLocal')); return; }
  $('fontModal').classList.remove('hide'); $('fontSearch').value = ''; showLocal(''); $('fontSearch').focus();
  $('fontSearch').oninput = e => showLocal(e.target.value.toLowerCase());
}
function showLocal(q) {
  const ul = $('fontList'); ul.innerHTML = '';
  localList.filter(f => !q || f.fullName.toLowerCase().includes(q)).slice(0, 300).forEach(f => {
    const li = document.createElement('li'); li.textContent = f.fullName;
    li.onclick = async () => { const blob = await f.blob(); await addCustomFont(f.fullName, await blob.arrayBuffer()); $('fontModal').classList.add('hide'); };
    ul.appendChild(li);
  });
}

// ---------- Bilde ----------
let imgCanvas = null, imgGeom = null;
function loadImage(file) {
  const url = URL.createObjectURL(file); const img = new Image();
  img.onload = () => {
    let w = img.naturalWidth || 1600, h = img.naturalHeight || 600;
    const k = 1600 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k);   // ca. 0,1 mm/px ved 150 mm
    const c = document.createElement('canvas'); c.width = w + 4; c.height = h + 4;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 2, 2, w, h);
    imgCanvas = c; URL.revokeObjectURL(url); imageChanged(); syncInputs();
  };
  img.onerror = () => note('?');
  img.src = url;
}
function imageChanged() {
  if (!imgCanvas) { changed(); return; }
  const g = imgCanvas.getContext('2d'), w = imgCanvas.width, h = imgCanvas.height;
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h), th = state.threshold;
  for (let i = 0; i < w * h; i++) { const l = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; let dark = l < th ? 1 : 0; if (state.invert) dark ^= 1; m[i] = dark; }
  imgGeom = K.imageGeometry(m, w, h); changed();
}

// ---------- Bygg og tegn ----------
let sign = null, building = 0;
async function rebuild() {
  const my = ++building; let src;
  try {
    if (state.src === 'text') {
      const lines = state.text.split('\n').map(s => s.replace(/\s+$/, '')).filter(s => s.length);
      if (!lines.length) { sign = null; render(t('empty')); return; }
      const font = await loadFont(state.font); src = { type: 'text', font }; state.lines = lines;
    } else {
      if (!imgGeom || !imgGeom.length) { sign = null; render(t('noImage')); return; }
      src = { type: 'shape', paths: imgGeom };
    }
    let backFont = null; if (state.backTextOn) { try { backFont = await loadFont(state.backFont); } catch (e) {} }
    let fallback = null; try { fallback = await loadFont('b:russo-one'); } catch (e) {}
    const s = K.buildSign(src, Object.assign({}, state, { lines: state.lines }), { backFont, fallback });
    if (my !== building) return; sign = s; render();
  } catch (e) { console.error(e); sign = null; render('!'); }
}
function render(msg) {
  if (state.view === '3d') { render3d(); info(); return; }
  const cv = $('cv'), g = cv.getContext('2d');
  if (!sign) { cv.width = 800; cv.height = 260; g.clearRect(0, 0, 800, 260); g.fillStyle = '#888'; g.font = '20px system-ui'; g.textAlign = 'center'; g.fillText(msg || '', 400, 135); $('info').textContent = ''; $('warn').textContent = ''; setExport(false); return; }
  const pad = 16, k = Math.min(1400 / sign.W, 700 / sign.H);
  cv.width = Math.round(sign.W * k + 2 * pad); cv.height = Math.round(sign.H * k + 2 * pad);
  const S = K.S;
  const path = paths => { g.beginPath(); for (const p of paths) { p.forEach((q, i) => { const x = pad + q.X / S * k, y = cv.height - pad - q.Y / S * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } };
  g.clearRect(0, 0, cv.width, cv.height);
  g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 5; path(sign.base); g.fillStyle = state.c1; g.fill('nonzero'); g.restore();
  path(sign.base); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.stroke();
  const back = state.view === 'back';
  if (back) { g.save(); g.translate(cv.width, 0); g.scale(-1, 1); }   // sett bakfra: speilvendt
  if (!back && sign.fill && sign.fill.length) { path(sign.fill); g.fillStyle = state.c3; g.fill('nonzero'); }
  if (!back) { path(sign.black); g.fillStyle = state.c2; g.fill('nonzero'); }
  else if (sign.back && sign.back.length) { path(sign.back); g.fillStyle = state.c2; g.fill('nonzero'); }
  g.setLineDash([5, 4]); g.strokeStyle = '#d64b1f'; g.lineWidth = 2;
  for (const h of sign.holes) { g.beginPath(); g.arc(pad + h.x * k, cv.height - pad - h.y * k, h.d / 2 * k, 0, 7); g.stroke(); }
  g.setLineDash([3, 3]); g.strokeStyle = '#1f5fd6';
  for (const r of (sign.recesses || [])) g.strokeRect(pad + r.x0 * k, cv.height - pad - r.y1 * k, (r.x1 - r.x0) * k, (r.y1 - r.y0) * k);
  g.setLineDash([]);
  if (back) g.restore();
  info(); setExport(true);
}
function info() {
  if (!sign) return;
  const parts = K.toPolys(sign.black).length;
  $('info').innerHTML = `<span>${t('size')}: <b>${sign.W.toFixed(0)} × ${sign.H.toFixed(1)} × ${(sign.opt.baseH + sign.opt.reliefH).toFixed(1)} mm</b></span>` +
    (sign.letterMm ? `<span>${t('letterH')}: <b>${sign.letterMm.toFixed(1)} mm</b></span>` : '') + `<span>${t('parts')}: <b>${parts}</b></span>`;
  $('warn').textContent = [...new Set(sign.warn)].filter(w => state.mode !== 'simple' || !/^(back|qr)/.test(w)).map(w => w === 'tapeSmall' && sign.tapeInfo ? t('wTapeSmall').replace('{w}', sign.tapeInfo.w.toFixed(0)).replace('{h}', sign.tapeInfo.h.toFixed(0)) : t({ hole: 'wHole', tape: 'wTape', depth: 'wDepth', backFit: 'wBackFit', backTape: 'wBackTape', qrSmall: 'wQrSmall', qrLong: 'wQrLong', backShrunk: 'wBackShrunk', qrDropped: 'wQrDropped' }[w] || 'wDepth')).join(' ');
  // teipnisjen er en bro over luft når skiltet ligger med forsiden opp – advar fra ca. 20 mm
  const tapeOn = state.holes === 'tape2' || state.tape;
  const tapeW = sign.tapeInfo ? Math.min(sign.tapeInfo.w, sign.tapeInfo.h) : (state.tapeW || 0) + 0.5;
  if (tapeOn && tapeW >= 20) $('warn').textContent = ($('warn').textContent + ' ' + t('wBridge').replace('{w}', tapeW.toFixed(0))).trim();
}
// ---------- 3D ----------
let three = null, meshKey = null;
function init3d() {
  if (three || !window.THREE) return three;
  const host = $('v3'); const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); host.appendChild(r.domElement);
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(35, 2, 1, 5000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 0.75));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.75); d1.position.set(-120, -160, 260); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xffffff, 0.35); d2.position.set(160, 120, -200); scene.add(d2);
  const ctl = new THREE.OrbitControls(cam, r.domElement); ctl.enableDamping = true;
  const group = new THREE.Group(); scene.add(group);
  three = { r, scene, cam, ctl, group, host, first: true };
  const size = () => { const w = host.clientWidth || 800, h = host.clientHeight || 440; r.setSize(w, h, false); r.domElement.style.width = '100%'; r.domElement.style.height = '100%'; cam.aspect = w / h; cam.updateProjectionMatrix(); };
  three.size = size; new ResizeObserver(size).observe(host); size();
  (function loop() { requestAnimationFrame(loop); if (!$('v3').classList.contains('hide')) { ctl.update(); r.render(scene, cam); } })();
  return three;
}
function geom(m) {
  const pos = new Float32Array(m.T.length * 9); let i = 0;
  for (const t of m.T) for (const v of t) { pos[i++] = m.V[v][0]; pos[i++] = m.V[v][1]; pos[i++] = m.V[v][2]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function render3d() {
  if (!sign) return; const T3 = init3d(); if (!T3) return; T3.size();
  if (meshKey !== sign) {
    meshKey = sign;
    while (T3.group.children.length) { const c = T3.group.children.pop(); c.geometry.dispose(); }
    const { base, relief, fill } = K.makeSolids(sign);
    const m1 = new THREE.Mesh(geom(K.meshOf(base)), new THREE.MeshStandardMaterial({ color: state.c1, roughness: 0.75, metalness: 0 }));
    const m2 = new THREE.Mesh(geom(K.meshOf(relief)), new THREE.MeshStandardMaterial({ color: state.c2, roughness: 0.6, metalness: 0 }));
    m1.userData.c = 'c1'; m2.userData.c = 'c2';
    T3.group.add(m1, m2);
    if (fill.length) { const m3 = new THREE.Mesh(geom(K.meshOf(fill)), new THREE.MeshStandardMaterial({ color: state.c3, roughness: 0.6, metalness: 0 })); m3.userData.c = 'c3'; T3.group.add(m3); } T3.group.position.set(-sign.W / 2, -sign.H / 2, 0);
    if (T3.first) { T3.first = false; const d = Math.max(sign.W, sign.H) * 1.05; T3.cam.position.set(0, -d * 0.45, d); T3.ctl.target.set(0, 0, 0); }
  }
  for (const m of T3.group.children) m.material.color.set(state[m.userData.c]);
}
function setExport(on) { document.querySelectorAll('[data-x]').forEach(b => b.disabled = !on); }

// ---------- Eksport ----------
function slug() { const s = (state.src === 'text' ? (state.lines && state.lines[0]) : 'skilt') || 'skilt'; return s.normalize('NFKD').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) || 'skilt'; }
function note(m) { $('warn').textContent = m; }
let dlCap;   // Claude-artefakt: nedlasting via plattformen (bare .zip er tillatt der)
async function dlCapability() { if (dlCap !== undefined) return dlCap; try { dlCap = (window.claude && window.claude.use) ? await window.claude.use('downloads') : null; } catch (e) { dlCap = null; } return dlCap; }
async function dl(files) {   // files: [[navn, data]]
  track('nedlasting', 'Lastet ned fil');
  const cap = await dlCapability();
  const asZip = cap || $('dlZip').checked;   // inne i Claude tillates bare .zip
  if (asZip) {
    const z = {}; for (const [n, d] of files) z[n] = d instanceof Uint8Array ? d : new TextEncoder().encode(d);
    const zipName = files[0][0].replace(/(_1_plate)?\.[^.]+$/, '') + '.zip', data = fflate.zipSync(z);
    if (cap) { try { await cap.save({ filename: zipName, data }); } catch (e) { if (e && e.code !== 'declined') note(e.message || e.code); } }
    else dl1(data, zipName);
    return;
  }
  files.forEach(([n, d], i) => setTimeout(() => dl1(d, n), i * 400));
}
async function zipNote() {
  const cap = await dlCapability();
  $('dlZip').disabled = !!cap; if (cap) $('dlZip').checked = true;
  $('dlZipNote').classList.toggle('hide', !cap);
}
function dl1(data, name) { const type = 'application/octet-stream'; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
function doExport(kind) {
  if (!sign) return; const n = slug();
  if (kind === '3mf') dl([[n + '.3mf', K.exportAll(sign, '3mf', [state.c1, state.c2, state.c3])]]);
  else if (kind === 'step') dl([[n + '.step', K.exportAll(sign, 'step')]]);
  else if (kind === 'stl') dl([[n + '.stl', K.exportAll(sign, 'stl')]]);
  else if (kind === 'stl2') { const f = [[n + '_1_plate.stl', K.exportAll(sign, 'stl-base')], [n + '_2_relieff.stl', K.exportAll(sign, 'stl-relief')]]; const ff = K.exportAll(sign, 'stl-fill'); if (ff) f.push([n + '_3_bokstaver.stl', ff]); dl(f); }
}



function markAdvanced() {
  const sec = id => $(id) && $(id).closest('section');
  const row = id => $(id) && ($(id).closest('label') || $(id).parentElement);
  const els = [document.querySelector('[data-src]').parentElement, $('btnLocalFonts').parentElement, document.querySelector('[data-t="fontNote"]'),
    row('align'), row('lineSpacing'), row('letterSpacing'), row('letterStyle'), row('outline'), row('double'), $('doubleBox'),
    row('shape'), $('rowCorner'), $('rowMargin'), $('rowCMargin'), row('frame'), $('frameBox'),
    row('baseH'), row('reliefH'), $('magBox'), $('screwBox'), $('rowHoleX'), $('rowTape'), $('tapeBox'),
    sec('backTextOn'), sec('btnCode')];
  for (const e of els) if (e) e.classList.add('adv');
}

// ---------- Bestilling (handlekurv) ----------
const PH = { no: ['Navn', 'Adresse', 'Postnr.', 'Sted', 'E-post', 'Telefon', 'Kommentar'], ru: ['Имя', 'Адрес', 'Индекс', 'Город', 'E-mail', 'Телефон', 'Комментарий'], en: ['Name', 'Address', 'Postcode', 'Town', 'E-mail', 'Phone', 'Comment'], uk: ['Ім\'я', 'Адреса', 'Індекс', 'Місто', 'E-mail', 'Телефон', 'Коментар'] };
function orderLang() {
  ['oName', 'oAddr', 'oZip', 'oCity', 'oEmail', 'oPhone', 'oNote'].forEach((id, i) => { $(id).placeholder = (PH[lang] || PH.no)[i]; });
  $('orderPriceNote').textContent = t('priceNote');
  updateAdd(); renderCart();
}
const SKIP = new Set(['view', 'lines', 'mode']);
function encodeDesign() {
  const o = {}; for (const k in state) if (!SKIP.has(k)) o[k] = state[k];
  const b = fflate.deflateSync(fflate.strToU8(JSON.stringify(o)), { level: 9 });
  let bin = ''; for (const x of b) bin += String.fromCharCode(x);
  return 'SKILT1:' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeDesign(code) {
  const m = /SKILT1:([A-Za-z0-9_-]+)/.exec(code || ''); if (!m) return null;
  const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return JSON.parse(fflate.strFromU8(fflate.inflateSync(u)));
}
function orderBlocked() {
  if (!sign) return t('oBlockSign');
  if (state.src !== 'text') return t('oBlockImg');
  if (!state.font.startsWith('b:') || (state.backTextOn && !state.backFont.startsWith('b:'))) return t('oBlockFont');
  return '';
}
function fontName(key) { const b = BUILTIN.find(f => 'b:' + f[0] === key); return b ? b[1].replace(/ ‹.*›/, '') : key; }
const HOLES_NO = { none: 'ingen hull', magnet2: '2 magnethull', magnet4: '4 magnethull', screw2: '2 skruehull', tape2: '2 teipnisjer' };
function magnetCount(st) { st = st || state; return st.holes === 'magnet2' ? 2 : st.holes === 'magnet4' ? 4 : 0; }
function hasTape(st) { st = st || state; return st.holes === 'tape2' || !!st.tape; }
const itemPrice = it => ORDER.price + (it.mags ? it.magCount * ORDER.magnetEach : 0);
let cart = store.get('cart', []);
const saveCart = () => store.set('cart', cart);
let magHoles = 0;   // husker antall hull, så valgt antall magneter nullstilles bare når festet endres
function magChosen() { const n = magnetCount(); if (!n) return 0; return Math.max(1, Math.min(20, parseInt($('oMagN').value) || n)); }
function updateAdd() {
  const holes = magnetCount();
  if (holes !== magHoles) { magHoles = holes; if (holes) $('oMagN').value = holes; }
  const n = magChosen();
  $('oMagRow').classList.toggle('hide', !holes);
  $('oMagNRow').classList.toggle('hide', !holes || !$('oMag').checked);
  $('oMagTxt').textContent = t('oMagAdd').replace('{n}', n).replace('{p}', n * ORDER.magnetEach);
  $('oTapeTxt').classList.toggle('hide', !hasTape()); $('oTapeTxt').textContent = t('oTapeFree');
  // prisen oppdateres med en gang når magneter eller antall endres
  const each = ORDER.price + (n && $('oMag').checked ? n * ORDER.magnetEach : 0);
  const qty = Math.max(1, Math.min(20, parseInt($('oQty').value) || 1));
  $('orderPrice').textContent = each + ' kr';
  $('orderPriceNote').textContent = t('priceNote') + (qty > 1 ? ' · ' + t('oTotal') + ' ' + each * qty + ' kr' : '');
}
function snapshot() {   // lite bilde av forsiden til handlekurven
  const keep = state.view; state.view = 'front'; render(); state.view = keep;
  const cv = $('cv'), w = 240, h = Math.max(20, Math.round(cv.height * w / cv.width));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h);
  const url = c.toDataURL('image/png'); render(); return url;
}
function addToCart() {
  const b = orderBlocked(); $('orderBlock').textContent = b; $('orderBlock').classList.toggle('hide', !b); if (b) return;
  const n = magnetCount();
  cart.push({
    id: Date.now().toString(36), code: encodeDesign(), img: snapshot(),
    text: state.text.split('\n').filter(x => x.trim()).join(' / '), font: fontName(state.font),
    size: sign.W.toFixed(0) + ' × ' + sign.H.toFixed(1) + ' mm', holes: state.holes, tape: hasTape(), tapeSize: sign.tapeInfo ? sign.tapeInfo.w.toFixed(0) + ' × ' + sign.tapeInfo.h.toFixed(0) + ' mm' : '', colors: state.c1 + ' / ' + state.c2 + (state.letterFill && state.letterStyle === 'outline' ? ' / ' + state.c3 + ' (bokstaver)' : ''),
    back: (state.backTextOn && state.backText.trim() ? state.backText.replace(/\n/g, ' / ') : '') + (state.qrOn && state.qrText ? ' + QR ' + state.qrText : ''),
    qty: Math.max(1, Math.min(20, parseInt($('oQty').value) || 1)), mags: !!(n && $('oMag').checked), magCount: magChosen() || n, magHoles: n,
  });
  saveCart(); $('oQty').value = 1; renderCart();
  $('orderDone').classList.add('hide');
  $('cartBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function renderCart() {
  const box = $('cartBox'), list = $('cartList'); box.classList.toggle('hide', !cart.length); list.innerHTML = '';
  if (!cart.length) { $('orderForm').classList.add('hide'); return; }
  cart.forEach((it, i) => {
    const row = document.createElement('div'); row.className = 'citem';
    const img = new Image(); img.src = it.img; img.alt = '';
    const tx = document.createElement('div'); tx.className = 't';
    const b1 = document.createElement('b'); b1.textContent = (i + 1) + '. ' + it.text;
    const sm = document.createElement('small');
    sm.textContent = it.size + ' · ' + it.font + ' · ' + (it.mags ? t('withMags').replace('{n}', it.magCount) : it.tape ? t('withTape') : HOLES_NO[it.holes]) + ' · ' + itemPrice(it) + ' ' + t('perPc');
    tx.append(b1, document.createElement('br'), sm);
    const ac = document.createElement('div'); ac.className = 'a';
    const q = document.createElement('input'); q.type = 'number'; q.min = 1; q.max = 20; q.value = it.qty; q.setAttribute('aria-label', t('oQty'));
    q.oninput = () => { it.qty = Math.max(1, Math.min(20, parseInt(q.value) || 1)); saveCart(); total(); };
    const open = document.createElement('button'); open.type = 'button'; open.className = 'linkbtn'; open.textContent = t('cartOpen');
    open.onclick = () => { try { Object.assign(state, decodeDesign(it.code), { view: state.view, mode: state.mode }); syncInputs(); fillFontSelect(); changed(); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} };
    const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'linkbtn'; rm.textContent = t('cartRemove');
    rm.onclick = () => { cart.splice(i, 1); saveCart(); renderCart(); };
    ac.append(q, open, rm); row.append(img, tx, ac); list.appendChild(row);
  });
  total();
}
function total() { const sum = cart.reduce((s, it) => s + it.qty * itemPrice(it), 0); $('cartTotal').textContent = sum + ' kr'; return sum; }
let lastRef = '';
const SITE_URL = 'https://esstariolai.github.io/skilt-paid/';
function buildOrder() {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  lastRef = 'SK-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const L = ['Bestilling ' + lastRef, 'Skilt: ' + cart.reduce((s, it) => s + it.qty, 0) + ' stk  ·  Totalt: ' + total() + ' kr (inkl. frakt)', ''];
  cart.forEach((it, i) => {
    L.push('— Skilt ' + (i + 1) + ': ' + it.qty + ' stk × ' + itemPrice(it) + ' kr',
      '  Tekst: ' + it.text, '  Font: ' + it.font + '  ·  Størrelse: ' + it.size + '  ·  Farger: ' + it.colors,
      '  Feste: ' + HOLES_NO[it.holes] + (it.magCount ? (it.mags ? ', magneter følger med (' + it.magCount + ' stk/skilt' + (it.magHoles && it.magCount !== it.magHoles ? ', ' + it.magHoles + ' hull' : '') + ')' : ', uten magneter') : '') + (it.tape ? ', dobbeltsidig teip følger med gratis' + (it.tapeSize ? ' (nisje ' + it.tapeSize + ')' : '') : ''));
    if (it.back) L.push('  Bakside: ' + it.back);
    L.push('  Åpne i generatoren: ' + SITE_URL + '#' + it.code, '  Kode: ' + it.code, '');
  });
  L.push('Navn: ' + $('oName').value.trim(), 'Adresse: ' + $('oAddr').value.trim(), 'Postnr./sted: ' + $('oZip').value.trim() + ' ' + $('oCity').value.trim(), 'E-post: ' + $('oEmail').value.trim());
  if ($('oPhone').value.trim()) L.push('Telefon: ' + $('oPhone').value.trim());
  if ($('oNote').value.trim()) L.push('Kommentar: ' + $('oNote').value.trim());
  L.push('', 'Kunden har bekreftet: skiltene lages etter kundens valg, ingen angrerett.');
  return L.join('\n');
}
function bindOrder() {
  $('btnOrder').onclick = addToCart;
  $('holes').addEventListener('change', updateAdd);
  $('oMag').addEventListener('change', updateAdd); $('oQty').addEventListener('input', updateAdd); $('oMagN').addEventListener('input', updateAdd);
  $('btnCheckout').onclick = () => { $('formTotal').textContent = total() + ' kr'; $('orderForm').classList.remove('hide'); $('orderDone').classList.add('hide'); $('oName').focus(); };
  ['oZip', 'oPhone'].forEach(id => $(id).addEventListener('input', () => $(id).setCustomValidity('')));
  $('orderForm').onsubmit = async e => {
    e.preventDefault(); if (!cart.length) return;
    if (!/^\d{4}$/.test($('oZip').value.trim())) { $('oZip').setCustomValidity(t('zipErr')); $('oZip').reportValidity(); return; } else $('oZip').setCustomValidity('');
    // bare norske telefonnumre: 8 siffer som starter på 2–9, valgfritt +47/0047 foran
    const ph = $('oPhone').value.replace(/[\s\-().]/g, '').replace(/^(\+47|0047)/, '');
    if (!/^[2-9]\d{7}$/.test(ph)) { $('oPhone').setCustomValidity(t('phoneErr')); $('oPhone').reportValidity(); return; } else $('oPhone').setCustomValidity('');
    const err = $('sendErr'); err.classList.add('hide');
    if (!ORDER.web3formsKey) { err.textContent = t('oNotReady'); err.classList.remove('hide'); return; }
    // inne i Claude blokkeres eksterne forespørsler – send bare fra den publiserte siden
    if (!/github\.io$|^localhost$|^127\./.test(location.hostname)) { err.innerHTML = t('oOnlySite').replace('{url}', '<a href="' + SITE_URL + '" target="_blank" rel="noopener">' + SITE_URL + '</a>'); err.classList.remove('hide'); return; }
    const txt = buildOrder(), btn = $('btnSend'); btn.disabled = true; btn.textContent = t('oSending');
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: ORDER.web3formsKey, subject: 'Ny bestilling ' + lastRef + ' – ' + total() + ' kr', from_name: 'Skiltgenerator',
          name: $('oName').value.trim(), email: $('oEmail').value.trim(), message: txt, botcheck: $('oBot').checked }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);
      track('bestilling', 'Bestilling sendt');
      $('oRefTxt').textContent = lastRef; $('orderForm').classList.add('hide'); $('cartBox').classList.add('hide'); $('addBox').classList.add('hide'); $('orderDone').classList.remove('hide');
      const pay = $('oPay');
      if (ORDER.payLink) { pay.href = ORDER.payLink + (/stripe\.com/.test(ORDER.payLink) ? (ORDER.payLink.includes('?') ? '&' : '?') + 'client_reference_id=' + lastRef : ''); pay.classList.remove('hide'); } else pay.classList.add('hide');
      cart = []; saveCart();
    } catch (ex) { console.warn('Web3Forms:', ex); err.textContent = t('oSendFail') + (ex && ex.message ? ' (' + String(ex.message).slice(0, 160) + ')' : ''); err.classList.remove('hide'); }
    finally { btn.disabled = false; btn.textContent = t('oSend'); }
  };
  $('btnNew').onclick = () => { $('orderDone').classList.add('hide'); $('addBox').classList.remove('hide'); renderCart(); };
  $('btnCode').onclick = () => {
    try { const o = decodeDesign($('codeIn').value); if (!o) throw 0; lockBack = true; Object.assign(state, o, { view: state.view, mode: state.mode }); syncInputs(); fillFontSelect(); changed(); $('codeMsg').textContent = t('codeOk'); }
    catch (e) { $('codeMsg').textContent = t('codeBad'); }
  };
}

// ---------- Start ----------
(async function init() {
  const nav = (navigator.language || 'no').toLowerCase();
  lang = store.get('lang', 'en');   // engelsk som standard; brukeren kan bytte språk selv
  for (const [k] of await idbAll()) custom.push([k, k]);
  markAdvanced(); bind(); bindOrder(); zipNote();
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { state.mode = b.dataset.mode; visibility(); save(); });
  document.querySelectorAll('[data-combo]').forEach(b => b.onclick = () => { [state.c1, state.c2] = b.dataset.combo === 'wb' ? ['#ffffff', '#151515'] : ['#151515', '#ffffff']; syncInputs(); save(); meshKey = null; render(); });
  // lenke fra bestillings-e-posten: …/skilt-paid/#SKILT1:… åpner nøyaktig det kunden bestilte
  try {
    const h = decodeURIComponent(location.hash || '');
    if (/SKILT1:/.test(h)) { const o = decodeDesign(h); if (o) { lockBack = true; Object.assign(state, o, { view: '3d', mode: 'adv' }); history.replaceState(null, '', location.pathname + location.search); } }
  } catch (e) { console.warn('Kunne ikke lese design fra lenken', e); }
  syncInputs(); applyLang(); rebuild();
})();
})();
