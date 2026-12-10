const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {mkdirSync} = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');

const url = process.env.FRONTEND_URL || 'http://localhost:3000';
const database = process.env.E2E_DATABASE || 'transport_e2e';
const password = process.env.DEMO_PASSWORD;
const screenshots = process.env.E2E_SCREENSHOTS;
const tokens = {};

assert(/^transport_e2e(?:_[a-z0-9_]+)?$/.test(database), 'Use an isolated transport_e2e database');
assert(password, 'Set DEMO_PASSWORD in the environment');
if (screenshots) mkdirSync(screenshots, {recursive: true});

function sql(query) {
    return execFileSync(process.env.E2E_PSQL || 'psql',
        ['-XAt', '-v', 'ON_ERROR_STOP=1', '-d', database, '-c', query], {encoding: 'utf8'}).trim();
}

async function api(method, endpoint, status, role, data) {
    const headers = {};
    if (role) headers.Authorization = 'Bearer ' + tokens[role];
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(url + '/api' + endpoint, {
        method, headers, body: data === undefined ? undefined : JSON.stringify(data),
        signal: AbortSignal.timeout(15000)
    });
    console.log(method, endpoint, response.status);
    assert.equal(response.status, status, method + ' ' + endpoint);
    const text = await response.text();
    return text && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null;
}

function responseFor(page, method, endpoint) {
    return page.waitForResponse(response =>
        new URL(response.url()).pathname === '/api' + endpoint && response.request().method() === method);
}

async function action(page, method, endpoint, status, locator) {
    const [response] = await Promise.all([responseFor(page, method, endpoint), locator.click()]);
    assert.equal(response.status(), status, method + ' ' + endpoint);
    return response;
}

async function photo(page, name) {
    if (screenshots) await page.screenshot({path: path.join(screenshots, name + '.png')});
}

async function signIn(browser, role, options = {}) {
    const page = await browser.newPage({viewport: {width: 1366, height: 850}, ...options});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.errors = errors;
    await page.goto(url);
    await page.locator('#username').waitFor();
    if (role === 'admin') await photo(page, '13-login');
    await page.locator('#username').fill('demo-' + role);
    await page.locator('#password').fill(password);
    const response = await action(page, 'POST', '/auth/login', 200, page.getByRole('button', {name: 'Войти'}));
    tokens[role] = (await response.json()).token;
    await page.waitForURL(value => value.pathname === '/');
    console.log('BROWSER login', role);
    return page;
}

async function section(page, id, target) {
    await page.locator('#mySidenav #' + id).click();
    if (target) await page.locator(target).first().waitFor();
}

async function addDriver(admin) {
    await section(admin, 'drivers', '.table-container');
    await admin.locator('.add-btn').click();
    const fields = admin.locator('.modal .input-field');
    const values = ['Учебный', 'Первый', 'Сценарий', 'E2E-LIC-01'];
    for (let i = 0; i < values.length; i++) await fields.nth(i).fill(values[i]);
    const response = await action(admin, 'POST', '/drivers', 201, admin.getByRole('button', {name: 'Добавить', exact: true}));
    await admin.getByText('E2E-LIC-01', {exact: true}).waitFor();
    await photo(admin, '17-drivers');
    return response.json();
}

async function addCar(admin) {
    await section(admin, 'cars', '.cars-table');
    await admin.locator('.add-btn').click();
    const fields = admin.locator('.modal .input-field');
    const values = ['Учебный', 'Контроль', 'А101АА00', '2024', '1000', '5000', '20000', '400000', '56.3', '44'];
    for (let i = 0; i < values.length; i++) await fields.nth(i).fill(values[i]);
    const driver = admin.locator('.modal .driver-selector');
    await driver.locator('option').filter({hasText: 'Учебный П.С.'}).waitFor({state: 'attached'});
    await driver.selectOption({label: 'Учебный П.С.'});
    const response = await action(admin, 'POST', '/cars', 201, admin.getByRole('button', {name: 'Добавить', exact: true}));
    await admin.getByText('Контроль', {exact: true}).first().waitFor();
    await photo(admin, '16-cars');
    return response.json();
}

async function setMedical(medic, label) {
    const row = medic.locator('.rl-table tr').filter({hasText: 'E2E-LIC-01'});
    await action(medic, 'POST', '/medical-checks', 201, row.getByRole('button', {name: label, exact: true}));
    const expected = label === 'Допустить' ? /^допущен в / : /^не допущен в /;
    await row.getByText(expected).waitFor();
}

async function inspect(inspector, fault = false) {
    await inspector.locator('.insp-car').filter({hasText: 'А101АА00'}).click();
    const submit = inspector.getByRole('button', {name: 'Завершить проверку'});
    assert(await submit.isDisabled());
    await inspector.getByRole('button', {name: 'Всё исправно'}).click();
    if (fault) {
        await inspector.locator('.insp-item').filter({hasText: 'Тормозная система'})
            .getByRole('button', {name: 'Неисправно', exact: true}).click();
        await inspector.getByPlaceholder('Что именно неисправно?').fill('Учебная неисправность');
    }
    await action(inspector, 'POST', '/inspections', 201, submit);
    await inspector.locator('.rl-msg').getByText(fault ? /^Контроль не пройден/ : 'Контроль пройден').waitFor();
}

async function checkTablet(page, selector, actionLabel, figure) {
    await page.locator(selector).first().waitFor();
    const control = page.getByRole('button', {name: actionLabel, exact: true}).first();
    const button = await control.boundingBox();
    assert(button.height >= 44);
    const panel = await page.locator('.rl-page').evaluate(element => ({
        client: element.clientWidth, scroll: element.scrollWidth
    }));
    assert(panel.scroll <= panel.client + 1, figure + ' overflows the tablet panel');
    await photo(page, figure);
}

async function workday(browser) {
    assert.equal(sql('SELECT count(*) FROM cars'), '0', 'Use accounts-only fixtures on a fresh test database');
    const [admin, dispatcher, inspector, medic, mechanic, device] = await Promise.all([
        signIn(browser, 'admin'),
        signIn(browser, 'dispatcher'),
        signIn(browser, 'inspector', {viewport: {width: 768, height: 1024}, hasTouch: true}),
        signIn(browser, 'medic', {viewport: {width: 1024, height: 768}, hasTouch: true}),
        signIn(browser, 'mechanic'),
        signIn(browser, 'device')
    ]);
    assert.equal(await device.locator('#mySidenav button').count(), 0);

    await section(admin, 'users', '.users-table');
    await admin.getByRole('cell', {name: 'demo-admin', exact: true}).waitFor();
    await photo(admin, '21-users');
    await section(admin, 'report', '.block-item-data');
    await admin.getByLabel('Стоимость ТО-1', {exact: true}).fill('1200');
    await action(admin, 'PUT', '/financial-report/data', 200, admin.getByRole('button', {name: 'Обновить', exact: true}));
    await admin.getByRole('status').getByText('Данные для отчёта сохранены.').waitFor();
    await photo(admin, '24-finance-admin');
    await section(dispatcher, 'report', '.block-item-data');
    assert(await dispatcher.getByLabel('Стоимость ТО-1', {exact: true}).isDisabled());
    assert.equal(await dispatcher.getByRole('button', {name: 'Обновить', exact: true}).count(), 0);
    assert.equal(await dispatcher.locator('#correcting').count(), 0);
    await photo(dispatcher, '24-finance-dispatcher');

    await section(admin, 'correcting', '.correcting-btn');
    await admin.locator('.correcting-btn:not([disabled])').waitFor();
    await admin.getByLabel('Климатический район').selectOption('COLD');
    await action(admin, 'POST', '/correcting', 200, admin.getByRole('button', {name: 'Обновить', exact: true}));
    await admin.getByRole('status').getByText('Нормативы и остатки пробега пересчитаны.').waitFor();
    await photo(admin, '22-correcting');
    const driver = await addDriver(admin);
    const car = await addCar(admin);
    const other = await api('POST', '/cars', 201, 'admin', {
        brand: 'Учебный', model: 'Параллельный', year: 2024, kilometrage: 800, licensePlate: 'А102АА00',
        normativeTo1: 5000, normativeTo2: 20000, normativeKr: 400000,
        latitude: 56.31, longitude: 44.01
    });

    await section(medic, 'medical', '.rl-table');
    await setMedical(medic, 'Допустить');
    console.log('Browser medical decision saved');
    await checkTablet(medic, '.rl-table', 'Допустить', '19-medical-landscape');
    await medic.setViewportSize({width: 768, height: 1024});
    await checkTablet(medic, '.rl-table', 'Допустить', '19-medical-portrait');
    await section(dispatcher, 'release', '.rl-table');
    const row = dispatcher.locator('.rl-table').first().locator('tr').filter({hasText: 'А101АА00'});
    const release = row.getByRole('button', {name: 'Выпустить', exact: true});
    await release.waitFor();
    assert(await release.isDisabled());

    await api('POST', '/inspections', 400, 'inspector', {carId: car.id, kind: 'PRE', results: []});
    await section(inspector, 'inspection', '.insp-car');
    await inspector.locator('.insp-car').filter({hasText: 'А101АА00'}).click();
    await checkTablet(inspector, '.insp-check', 'Исправно', '18-inspection-portrait');
    await inspector.setViewportSize({width: 1024, height: 768});
    await checkTablet(inspector, '.insp-check', 'Исправно', '18-inspection-landscape');
    await inspect(inspector, true);
    console.log('Browser critical defect and inspection recorded');
    await section(mechanic, 'orders', '.wo');
    const detected = mechanic.locator('.wo').filter({hasText: 'Учебная неисправность'});
    await detected.getByRole('button', {name: 'Ремонт выполнен'}).click();
    await detected.locator('.wo-outcome').getByText('Ремонт выполнен', {exact: true}).waitFor();
    await inspect(inspector);

    await section(dispatcher, 'map', '.car-map');
    await dispatcher.locator('.leaflet-marker-icon').first().waitFor();
    await dispatcher.locator('.leaflet-marker-icon').first().click();
    await dispatcher.locator('.leaflet-popup-content').waitFor();
    await photo(dispatcher, '15-map');
    await section(dispatcher, 'release', '.rl-table');
    await row.getByText('готов', {exact: true}).waitFor();
    await api('POST', '/medical-checks', 201, 'medic', {driverId: driver.id, admitted: false});
    const staleOrder = await api('POST', '/work-orders', 201, 'dispatcher', {carId: car.id, description: 'Учебная проверка конфликта'});
    const conflict = await action(dispatcher, 'POST', '/waybills', 409, release);
    const reasons = (await conflict.json()).reasons;
    assert(reasons.length >= 2);
    const alert = dispatcher.getByRole('alert').filter({hasText: 'Выпуск запрещён'});
    for (const reason of reasons) await alert.getByText(reason, {exact: true}).waitFor();
    await photo(dispatcher, '14-release-conflict');
    await setMedical(medic, 'Допустить');
    await api('PATCH', '/work-orders/' + staleOrder.id, 200, 'mechanic', {status: 'CLOSED'});
    await inspect(inspector);
    await row.getByText('готов', {exact: true}).waitFor();
    await action(dispatcher, 'POST', '/waybills', 201, release);
    await row.getByText('на линии', {exact: true}).waitFor();
    await photo(dispatcher, '14-release');

    sql('UPDATE cars SET km_before_to1=fact_to1*0.05+0.02 WHERE id=' + car.id);
    const gps = await Promise.all([
        api('PATCH', '/cars/coordinates/' + car.id, 200, 'device', {latitude: 56.301, longitude: 44}),
        api('PATCH', '/cars/coordinates/' + other.id, 200, 'device', {latitude: 56.311, longitude: 44.01})
    ]);
    assert(gps[0].kilometrage > car.kilometrage && gps[1].kilometrage > other.kilometrage);
    const samePoint = await api('PATCH', '/cars/coordinates/' + car.id, 200, 'device', {latitude: 56.301, longitude: 44});
    assert.equal(samePoint.kilometrage, gps[0].kilometrage);
    assert(samePoint.kmBeforeTo1 < samePoint.factTo1 * 0.05);
    await section(dispatcher, 'orders', '.wo-new');
    const notes = dispatcher.getByRole('textbox', {name: 'Описание неисправности'});
    await notes.fill('Учебная заявка с линии');
    const abortOnce = route => route.request().method() === 'POST' ? route.abort() : route.continue();
    await dispatcher.route('**/api/work-orders', abortOnce);
    await dispatcher.getByRole('button', {name: 'Создать', exact: true}).click();
    await dispatcher.getByRole('alert').getByText('Нет связи с сервером. Повторите попытку.').waitFor();
    assert.equal(await notes.inputValue(), 'Учебная заявка с линии');
    await dispatcher.unroute('**/api/work-orders', abortOnce);
    await dispatcher.getByRole('combobox', {name: 'Транспортное средство'}).selectOption(String(car.id));
    await action(dispatcher, 'POST', '/work-orders', 201, dispatcher.getByRole('button', {name: 'Создать', exact: true}));
    await dispatcher.getByText('Учебная заявка с линии', {exact: true}).waitFor();
    assert.equal(await dispatcher.getByRole('button', {name: 'Ремонт выполнен', exact: true}).count(), 0);

    await section(dispatcher, 'release', '.rl-table');
    const returnButton = row.getByRole('button', {name: 'Вернуть с линии'});
    const [returned] = await Promise.all([
        dispatcher.waitForResponse(response => new URL(response.url()).pathname.startsWith('/api/waybills/close/')),
        returnButton.click()
    ]);
    assert.equal(returned.status(), 200);
    await dispatcher.getByRole('status').getByText(/вернулся с линии/).waitFor();

    const defect = mechanic.locator('.wo').filter({hasText: 'Учебная заявка с линии'});
    await defect.getByRole('button', {name: 'Ремонт выполнен', exact: true}).click();
    await defect.locator('.wo-outcome').getByText('Ремонт выполнен', {exact: true}).waitFor();
    const plan = mechanic.locator('.wo.plan').filter({hasText: 'А101АА00'}).filter({hasText: 'ТО-1'});
    await plan.getByText(/Остаток /).waitFor();
    await photo(mechanic, '20-work-orders-open');
    await plan.getByRole('button', {name: 'Взять в работу'}).click();
    await plan.getByText('в работе', {exact: true}).waitFor();
    await plan.getByRole('button', {name: 'ТО выполнено'}).click();
    await plan.locator('.wo-outcome').getByText('ТО выполнено', {exact: true}).waitFor();
    const serviced = await api('GET', '/cars/' + car.id, 200, 'admin');
    assert.equal(serviced.kmBeforeTo1, serviced.factTo1);

    sql('UPDATE cars SET fact_to1=2800, km_before_to1=100 WHERE id=' + other.id);
    await section(admin, 'correcting', '.correcting-btn');
    await admin.locator('.correcting-btn:not([disabled])').waitFor();
    await admin.getByLabel('Климатический район').selectOption('TEMPERATE');
    await action(admin, 'POST', '/correcting', 200, admin.getByRole('button', {name: 'Обновить', exact: true}));
    await admin.getByRole('status').getByText('Нормативы и остатки пробега пересчитаны.').waitFor();
    const corrected = await api('GET', '/cars/' + other.id, 200, 'admin');
    assert.equal(corrected.factTo1 - corrected.kmBeforeTo1, 2700);
    await mechanic.locator('.wo.plan').filter({hasText: 'А102АА00'})
        .getByText('Отменена после изменения нормативов').waitFor();
    await photo(mechanic, '20-work-orders-closed');

    await row.getByText(/Нужен повторный контроль/).waitFor();
    assert(await release.isDisabled());
    await inspect(inspector);
    await row.getByText('готов', {exact: true}).waitFor();
    await action(dispatcher, 'POST', '/waybills', 201, release);

    // The two steps used by ScheduledService at midnight, run explicitly on the isolated database.
    sql('SELECT clear_log()');
    await api('GET', '/cars/update-avg-km', 200, 'admin');
    const history = Number(sql('SELECT kilometrage FROM history WHERE car_id=' + car.id + ' AND h_date=current_date'));
    assert(history > 0);
    const average = await api('GET', '/cars/' + car.id, 200, 'admin');
    assert(average.avgKilometrage > 0);
    const finances = await api('GET', '/financial-report', 200, 'dispatcher');
    assert(finances.totalKilometrage > 0);
    assert((await api('GET', '/calendar/maint-cars', 200, 'dispatcher')).calendar.length >= 2);
    await section(dispatcher, 'calendar', '.calendar-item');
    await photo(dispatcher, '23-calendar');
    await section(dispatcher, 'report', '.financial-cars-table .row');
    await photo(dispatcher, '24-finance-after-history');

    for (const page of [admin, dispatcher, inspector, medic, mechanic, device]) assert.deepEqual(page.errors, []);
    console.log('WORKDAY PASSED · six roles, real HTTP, plan DONE/CANCELLED, repeat release and daily history');
}

async function main() {
    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || undefined,
        proxy: process.env.CHROMIUM_PROXY ? {server: process.env.CHROMIUM_PROXY, bypass: 'localhost,127.0.0.1'} : undefined
    });
    try {
        await workday(browser);
    } finally {
        await browser.close();
    }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
