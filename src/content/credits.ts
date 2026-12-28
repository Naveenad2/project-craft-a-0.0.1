import { fullPhotos } from "./full-photos";
import { photos } from "./photos";

/** Pexels photographers and the numbers of their photographs. */
const BY: Record<string, readonly number[]> = {
  "Angela Roma": [7479507, 7479518, 7479540, 7479561, 7479965, 7479970],
  "Ravi Roshan": [20830783],
  "Alexander Krivitskiy": [2778832],
  "Chermiti Mohamed": [3142446],
  "Andrea Piacquadio": [3768163],
  "Anna Shvets": [5069612],
  Kaboompics: [4046568, 5240292, 5240316, 6642939],
  "Armin Rimoldi": [5301566],
  "cottonbro studio": [5701545, 7018681],
  "Fashola Tobi": [5899718],
  "Jana Kukebal": [6496467],
  "Gustavo Fring": [7446660, 7446674, 7446683, 7446684],
  "Pavel Danilyuk": [8442021],
  "Revathi Seraman": [8989818],
  "Towfiqu Barbhuiya": [9755382],
  "Orhun Rüzgar ÖZ": [10822319],
  "Mohammed Nasim": [12593493],
  "Lucas Guimarães Bueno": [13060606],
  "David Brown": [13832849],
  "A J U A J M A L": [14216319],
  "ANVA Marketing": [14438367],
  Midtrack: [14996840],
  "Kerim Eveyik": [16032366, 37079563],
  "Fernando Serrano": [16100839],
  "Shovan Datta": [17184889],
  "Bardia Golzar": [17498437],
  "Eumorfia Panera": [18209809],
  "MUCYO EMILIE": [25293894],
  Karina: [27555550],
  "Laura Beauty Designer | Brasil": [27666913],
  "Regan Dsouza": [33380013],
  "Wolfgang Weiser": [33485852],
  "Daniel & Hannah Snipes": [34220539],
  "Maria M.": [34302340],
  "wal_ 172619": [36179334],
  "Fernando Capetillo": [39303923],
  "Satyam Pixels": [39542894, 39767288],
  "Sruthik Koneti": [40063712],
  "Marie Gaebel": [40393808],
  "Hülya Ermiş Belek": [40594081, 41057961],
  "Akshat Pandit": [41731728],
};

/** Every photograph on the site, including the two under the dermatoscope. */
export const usedPhotos = new Set<number>([...Object.values(photos), ...Object.values(fullPhotos)].map((photo) => photo.id).concat(7479507, 4046568));

export const photographers = Object.entries(BY)
  .map(([name, ids]) => ({ name, ids: ids.filter((id) => usedPhotos.has(id)) }))
  .filter(({ ids }) => ids.length > 0)
  .sort((a, b) => a.name.localeCompare(b.name, "en"));
