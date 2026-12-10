<template>
  <div class="rl-page insp">
    <p class="rl-title">Предрейсовый контроль технического состояния</p>
    <p class="rl-sub">Выберите транспортное средство и отметьте обязательные пункты проверки.</p>

    <div v-if="loadError" class="rl-msg bad" role="alert">{{ loadError }}</div>
    <div v-if="error" class="rl-msg bad" role="alert">{{ error }}</div>
    <div class="insp-layout">
      <div class="insp-cars">
        <button v-for="car in cars" :key="car.id"
                :class="['insp-car', {selected: selected && selected.id === car.id}]" :disabled="pending" @click="select(car)">
          <span class="gn">{{ car.garageNo }}</span>
          <span class="nm">{{ car.brand }} {{ car.model }}</span>
          <span class="pl">{{ car.licensePlate }}</span>
          <span v-if="car.todayResult === true" class="rl-chip ready">пройден</span>
          <span v-else-if="car.todayResult === false" class="rl-chip blocked">не пройден</span>
          <span v-else class="rl-chip gray">не проверен</span>
        </button>
      </div>

      <div class="insp-check">
        <div v-if="!selected" class="rl-card rl-muted">← Выберите транспортное средство из списка</div>
        <template v-else>
          <div v-if="result" :class="['rl-msg', result.passed ? 'ok' : 'bad']">
            <b>{{ result.passed ? 'Контроль пройден' : 'Контроль не пройден: транспорт заблокирован, создана заявка на ремонт' }}</b>
            <div v-for="d in result.defects" :key="d">• {{ d }}</div>
          </div>
          <div class="rl-card">
            <p class="insp-head">{{ selected.garageNo }} · {{ selected.brand }} {{ selected.model }} · {{ selected.licensePlate }}</p>
            <div v-for="item in items" :key="item.id" class="insp-item">
              <div class="insp-name">{{ item.name }} <span v-if="!item.critical" class="rl-muted">(некритичный)</span></div>
              <div class="insp-btns">
                <button :class="['insp-ok', {on: answers[item.id] && answers[item.id].ok === true}]" @click="setOk(item, true)">Исправно</button>
                <button :class="['insp-bad', {on: answers[item.id] && answers[item.id].ok === false}]" @click="setOk(item, false)">Неисправно</button>
              </div>
              <input v-if="answers[item.id] && answers[item.id].ok === false" class="rl-input insp-comment"
                     v-model="answers[item.id].comment" placeholder="Что именно неисправно?">
            </div>
            <div class="insp-footer">
              <button class="rl-btn outline big" @click="allOk">Всё исправно</button>
              <button class="rl-btn big" :disabled="pending || loading || !complete" @click="submit">Завершить проверку</button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
import {InspectionService} from "@/services/InspectionService";
import {apiErrorMessage} from "@/utils/ApiError";

export default {
  name: "InspectionPanel",
  data() {
    return {cars: [], items: [], selected: null, answers: {}, result: null, error: '', loadError: '', pending: false, loading: false, timer: null};
  },
  computed: {
    complete() {
      return this.items.length > 0 && this.items.every(item => !item.critical || this.answers[item.id]);
    }
  },
  mounted() {
    this.load();
    this.timer = setInterval(() => { if (!this.pending && !this.loading) this.load(); }, 5000);
  },
  beforeUnmount() {
    clearInterval(this.timer);
  },
  methods: {
    async load() {
      this.loading = true;
      try {
        [this.items, this.cars] = await Promise.all([InspectionService.getCheckItems(), InspectionService.getCars()]);
        this.loadError = '';
      } catch (error) {
        this.loadError = apiErrorMessage(error, 'Не удалось загрузить предрейсовый контроль.');
      } finally {
        this.loading = false;
      }
    },
    select(car) {
      this.selected = car;
      this.answers = {};
      this.result = null;
      this.error = '';
    },
    setOk(item, ok) {
      this.answers[item.id] = {ok, comment: this.answers[item.id]?.comment || ''};
    },
    allOk() {
      this.items.forEach(item => this.setOk(item, true));
    },
    async submit() {
      this.pending = true;
      this.error = '';
      this.result = null;
      try {
        const results = this.items.filter(item => this.answers[item.id])
          .map(item => ({checkItemId: item.id, ...this.answers[item.id]}));
        this.result = await InspectionService.inspect({carId: this.selected.id, kind: 'PRE', results});
        this.answers = {};
        this.cars = await InspectionService.getCars();
      } catch (error) {
        const fallback = this.result ? 'Контроль сохранён. Не удалось обновить список машин.' : 'Не удалось сохранить результаты контроля.';
        this.error = apiErrorMessage(error, fallback);
      } finally {
        this.pending = false;
        this.$el.scrollTop = 0;
      }
    }
  }
};
</script>

<style scoped>
.rl-page { padding: 20px 28px; font-family: Avenir, Helvetica, Arial, sans-serif; color: #1f2a24; box-sizing: border-box; height: 100%; overflow-y: auto; text-align: left; }
.rl-title { font-size: 22px; font-weight: 700; margin: 6px 0 14px; }
.rl-sub { font-size: 15px; color: #5d6b63; margin: -8px 0 16px; }
.rl-tiles { display: flex; gap: 14px; margin-bottom: 20px; flex-wrap: wrap; }
.rl-tile { flex: 1; min-width: 150px; background: var(--green-light); border-radius: 10px; padding: 12px 16px; }
.rl-tile .n { font-size: 30px; font-weight: 700; color: var(--green-dark); }
.rl-tile .t { font-size: 14px; color: #44524a; }
.rl-tile.warn { background: #fdecea; } .rl-tile.warn .n { color: #c0392b; }
.rl-tile.blue { background: #e8f0fb; } .rl-tile.blue .n { color: #2c5aa0; }
.rl-table { width: 100%; border-collapse: collapse; font-size: 15px; margin-bottom: 26px; }
.rl-table th { text-align: left; font-size: 13px; color: #5d6b63; font-weight: 600; padding: 8px 8px; border-bottom: 2px solid var(--green-hover); }
.rl-table td { padding: 9px 8px; border-bottom: 1px solid #e6ece8; vertical-align: top; }
.rl-table tr.blocked td { background: #fff6f5; }
.rl-ok { color: var(--green-dark); font-weight: 700; }
.rl-bad { color: #c0392b; font-weight: 700; }
.rl-muted { color: #8a968f; }
.rl-reasons { margin: 4px 0 0; padding-left: 16px; color: #c0392b; font-size: 13px; }
.rl-chip { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.rl-chip.ready { background: var(--green-light); color: var(--green-dark); }
.rl-chip.online { background: #e8f0fb; color: #2c5aa0; }
.rl-chip.blocked { background: #fdecea; color: #c0392b; }
.rl-chip.gray { background: #eef1ef; color: #5d6b63; }
.rl-btn { background: var(--green); color: #fff; border: none; border-radius: 6px; padding: 7px 14px; font-size: 14px; cursor: pointer; }
.rl-btn:hover { background: var(--green-dark); }
.rl-btn:disabled { background: #c9d3cd; cursor: not-allowed; }
.rl-btn.outline { background: #fff; color: var(--green-dark); border: 1px solid var(--green); }
.rl-btn.red { background: #c0392b; } .rl-btn.red:hover { background: #a93226; }
.rl-btn.big { font-size: 18px; padding: 12px 22px; border-radius: 8px; }
.rl-select, .rl-input { border: 1px solid #c9d3cd; border-radius: 6px; padding: 6px 8px; font-size: 14px; background: #fff; }
.rl-msg { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 15px; }
.rl-msg.ok { background: var(--green-light); color: var(--green-dark); }
.rl-msg.bad { background: #fdecea; color: #c0392b; }
.rl-card { background: #fff; border: 1px solid #e0e8e3; border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; }
.rl-warn { color: #b9770e; font-weight: 700; }
.insp-layout { display: flex; gap: 22px; align-items: flex-start; }
.insp-cars { width: 300px; flex-shrink: 0; }
.insp-car { display: grid; grid-template-columns: 46px 1fr; grid-template-rows: auto auto auto; width: 100%; text-align: left;
  background: #fff; border: 1px solid #e0e8e3; border-radius: 10px; padding: 10px 12px; margin-bottom: 8px; cursor: pointer; font-family: inherit; }
.insp-car.selected { border: 2px solid var(--green); background: var(--green-light); }
.insp-car .gn { grid-row: 1 / 4; font-size: 20px; font-weight: 700; color: var(--green-dark); align-self: center; }
.insp-car .nm { font-size: 16px; font-weight: 600; }
.insp-car .pl { font-size: 13px; color: #5d6b63; margin-bottom: 4px; }
.insp-car .rl-chip { justify-self: start; }
.insp-check { flex: 1; }
.insp-head { font-size: 18px; font-weight: 700; margin: 0 0 10px; }
.insp-item { display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 10px 0; border-bottom: 1px solid #eef1ef; }
.insp-name { font-size: 17px; }
.insp-btns button { font-size: 16px; padding: 10px 18px; border-radius: 8px; margin-left: 8px; cursor: pointer; background: #fff; font-family: inherit; }
.insp-ok { border: 2px solid var(--green); color: var(--green-dark); }
.insp-ok.on { background: var(--green) !important; color: #fff; }
.insp-bad { border: 2px solid #c0392b; color: #c0392b; }
.insp-bad.on { background: #c0392b !important; color: #fff; }
.insp-comment { grid-column: 1 / 3; margin-top: 8px; font-size: 15px; padding: 8px; }
.insp-footer { display: flex; justify-content: space-between; margin-top: 16px; }

@media (max-width: 900px) {
  .insp-layout { flex-direction: column; gap: 12px; }
  .insp-cars { width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 6px; max-height: 180px; overflow-y: auto; }
  .insp-check { width: 100%; }
  .insp-footer { flex-wrap: wrap; gap: 8px; }
}
.insp-btns button, .insp-car { min-height: 44px; }
</style>
