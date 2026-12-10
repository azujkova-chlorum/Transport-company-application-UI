<template>
  <div class="rl-page">
    <p class="rl-title">Предрейсовый медицинский осмотр</p>
    <p class="rl-sub">Отметьте заключение по каждому водителю. Водитель без допуска не может быть выпущен на линию.</p>

    <div class="rl-tiles">
      <div class="rl-tile"><div class="n">{{ drivers.filter(d => d.admitted === true).length }}</div><div class="t">допущены</div></div>
      <div class="rl-tile warn"><div class="n">{{ drivers.filter(d => d.admitted === false).length }}</div><div class="t">не допущены</div></div>
      <div class="rl-tile blue"><div class="n">{{ drivers.filter(d => d.admitted === null).length }}</div><div class="t">ещё не прошли осмотр</div></div>
    </div>

    <div v-if="loadError" class="rl-msg bad" role="alert">{{ loadError }}</div>
    <div v-if="error" class="rl-msg bad" role="alert">{{ error }}</div>
    <table class="rl-table">
      <tr><th>Водитель</th><th>Водительское удостоверение</th><th>Заключение сегодня</th><th></th></tr>
      <tr v-for="d in drivers" :key="d.id">
        <td><b>{{ d.name }}</b></td>
        <td>
          {{ d.license }}<br>
          <span :class="d.licenseExpired ? 'rl-bad' : 'rl-muted'">действует до {{ d.licenseValidTo }}{{ d.licenseExpired ? ' — истек!' : '' }}</span>
        </td>
        <td>
          <span v-if="d.admitted === true" class="rl-chip ready">допущен в {{ d.time }}</span>
          <span v-else-if="d.admitted === false" class="rl-chip blocked">не допущен в {{ d.time }}</span>
          <span v-else class="rl-chip gray">не проводился</span>
        </td>
        <td class="med-btns">
          <button class="rl-btn" :disabled="pending || loading" @click="mark(d, true)">Допустить</button>
          <button class="rl-btn red" :disabled="pending || loading" @click="mark(d, false)">Не допускать</button>
        </td>
      </tr>
    </table>
  </div>
</template>

<script>
import {MedicalCheckService} from "@/services/MedicalCheckService";
import {apiErrorMessage} from "@/utils/ApiError";

export default {
  name: "MedicalPanel",
  data() {
    return {drivers: [], error: '', loadError: '', pending: false, loading: false, timer: null};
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
        this.drivers = await MedicalCheckService.getDriversStatus();
        this.loadError = '';
      } catch (error) {
        this.loadError = apiErrorMessage(error, 'Не удалось загрузить медосмотры.');
      } finally {
        this.loading = false;
      }
    },
    async mark(driver, admitted) {
      this.pending = true;
      this.error = '';
      try {
        await MedicalCheckService.save(driver.id, admitted);
        await this.load();
      } catch (error) {
        this.error = apiErrorMessage(error, 'Не удалось сохранить заключение.');
      } finally {
        this.pending = false;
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
.med-btns button { margin-right: 8px; }

.med-btns button { min-height: 44px; margin-bottom: 4px; white-space: nowrap; }
@media (max-width: 900px) {
  .rl-page { padding: 16px; }
  .rl-table th, .rl-table td { padding: 8px 4px; }
}
</style>
