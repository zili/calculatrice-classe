// Éléments de la page
const ecranOperation = document.getElementById("operation");
const ecranResultat = document.getElementById("resultat");
const clavier = document.getElementById("clavier");

// État de la calculatrice
let termes = [];      // ex. : [2, "+", 3, "×"]
let saisie = "0";     // nombre en cours de saisie
let historique = "";  // calcul affiché après « = »
let termine = false;  // vrai juste après « = »
let erreur = "";      // message d'erreur éventuel

// Affichage : on écrit les nombres à la française (virgule)
function formater(texte) {
  return String(texte).replace(/^-/, "−").replace(".", ",");
}

// Évite les résultats du type 0,1 + 0,2 = 0,30000000000000004
function arrondir(nombre) {
  return Number(nombre.toPrecision(12));
}

function afficher() {
  const enCours = termes
    .map((t) => (typeof t === "number" ? formater(t) : t))
    .join(" ");
  ecranOperation.textContent = termine ? historique : enCours;

  let texte = erreur;
  if (!erreur) {
    // Si rien n'est saisi après un opérateur, on garde le dernier nombre
    texte = formater(saisie !== "" ? saisie : termes[termes.length - 2]);
  }
  ecranResultat.textContent = texte;
  ecranResultat.classList.toggle("long", texte.length > 11);
}

function vider() {
  termes = [];
  saisie = "0";
  historique = "";
  termine = false;
  erreur = "";
}

function ajouterChiffre(chiffre) {
  if (termine || erreur) vider();
  if (saisie === "0") saisie = chiffre;
  else if (saisie === "-0") saisie = "-" + chiffre;
  else if (saisie.replace(/\D/g, "").length < 12) saisie += chiffre;
}

function ajouterVirgule() {
  if (termine || erreur) vider();
  if (saisie === "") saisie = "0.";
  else if (!saisie.includes(".")) saisie += ".";
}

function choisirOperateur(operateur) {
  if (erreur) return;
  if (saisie === "") {
    // Deux opérateurs de suite : le dernier remplace le précédent
    termes[termes.length - 1] = operateur;
  } else {
    termes.push(Number(saisie), operateur);
    saisie = "";
  }
  termine = false;
}

// Priorité des opérations : d'abord × et ÷, ensuite + et −
function calculer(liste) {
  const reste = [liste[0]];
  for (let i = 1; i < liste.length; i += 2) {
    const operateur = liste[i];
    const nombre = liste[i + 1];
    if (operateur === "×") reste.push(reste.pop() * nombre);
    else if (operateur === "÷") reste.push(reste.pop() / nombre);
    else reste.push(operateur, nombre);
  }

  let total = reste[0];
  for (let i = 1; i < reste.length; i += 2) {
    total = reste[i] === "+" ? total + reste[i + 1] : total - reste[i + 1];
  }
  return total;
}

function egal() {
  if (termine || erreur || termes.length === 0) return;

  if (saisie === "") termes.pop(); // on ignore un opérateur sans nombre
  else termes.push(Number(saisie));

  const divisionParZero = termes.some((t, i) => t === "÷" && termes[i + 1] === 0);
  const total = calculer(termes);

  historique = termes.map((t) => (typeof t === "number" ? formater(t) : t)).join(" ") + " =";
  termes = [];
  termine = true;

  if (divisionParZero) erreur = "Division par zéro impossible";
  else if (!Number.isFinite(total)) erreur = "Nombre trop grand";
  else saisie = String(arrondir(total));
}

function retour() {
  if (termine || erreur) return vider();
  saisie = saisie.slice(0, -1);
  if (saisie === "" || saisie === "-") saisie = "0";
}

function changerSigne() {
  if (erreur) return vider();
  if (saisie === "") saisie = "-0";
  else saisie = saisie.startsWith("-") ? saisie.slice(1) : "-" + saisie;
}

function pourcentage() {
  if (erreur || saisie === "") return;
  saisie = String(arrondir(Number(saisie) / 100));
}

const actions = {
  vider,
  retour,
  egal,
  virgule: ajouterVirgule,
  signe: changerSigne,
  pourcent: pourcentage,
};

// Clics sur les touches
clavier.addEventListener("click", (evenement) => {
  const touche = evenement.target.closest("button");
  if (!touche) return;

  const { chiffre, operateur, action } = touche.dataset;
  if (chiffre) ajouterChiffre(chiffre);
  else if (operateur) choisirOperateur(operateur);
  else actions[action]();
  afficher();
});

// La souris ne déplace pas le focus, pour que « Entrée » calcule toujours
clavier.addEventListener("mousedown", (evenement) => evenement.preventDefault());

// Utilisation avec le clavier de l'ordinateur
const raccourcis = {
  "+": '[data-operateur="+"]',
  "-": '[data-operateur="−"]',
  "*": '[data-operateur="×"]',
  "/": '[data-operateur="÷"]',
  ",": '[data-action="virgule"]',
  ".": '[data-action="virgule"]',
  "%": '[data-action="pourcent"]',
  "=": '[data-action="egal"]',
  Enter: '[data-action="egal"]',
  Backspace: '[data-action="retour"]',
  Escape: '[data-action="vider"]',
};

document.addEventListener("keydown", (evenement) => {
  if (evenement.ctrlKey || evenement.metaKey || evenement.altKey) return;
  // « Entrée » sur une touche atteinte avec Tab active cette touche
  if (evenement.key === "Enter" && evenement.target.matches("button")) return;

  const selecteur = /^\d$/.test(evenement.key)
    ? `[data-chiffre="${evenement.key}"]`
    : raccourcis[evenement.key];
  if (!selecteur) return;

  evenement.preventDefault();
  clavier.querySelector(selecteur).click();
});
