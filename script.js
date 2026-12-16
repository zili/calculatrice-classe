// Éléments de la page
const ecranOperation = document.getElementById("operation");
const ecranResultat = document.getElementById("resultat");
const clavier = document.getElementById("clavier");
const boutonMode = document.getElementById("mode");
const panneauScientifique = document.getElementById("scientifique");
const boutonAngle = document.getElementById("angle");

// État de la calculatrice
let termes = [];        // ex. : [2, "×", "(", 3, "+"]
let saisie = "0";       // nombre en cours de saisie
let historique = "";    // calcul affiché après « = »
let termine = false;    // vrai juste après « = »
let remplacer = false;  // le prochain chiffre remplace le nombre affiché
let erreur = "";        // message d'erreur éventuel
let degres = true;      // unité des angles : degrés ou radians

// Affichage : on écrit les nombres à la française (virgule)
function formater(texte) {
  return String(texte).replace(/^-/, "−").replace(".", ",");
}

function ecrire(liste) {
  return liste.map((t) => (typeof t === "number" ? formater(t) : t)).join(" ");
}

// Évite les résultats du type 0,1 + 0,2 = 0,30000000000000004
function arrondir(nombre) {
  return Number(nombre.toPrecision(12));
}

const dernier = () => termes[termes.length - 1];
const parenthesesOuvertes = () =>
  termes.filter((t) => t === "(").length - termes.filter((t) => t === ")").length;

// Position de la « ( » qui correspond à la dernière « ) »
function debutDuGroupe() {
  let profondeur = 0;
  for (let i = termes.length - 1; i >= 0; i--) {
    if (termes[i] === ")") profondeur++;
    if (termes[i] === "(" && --profondeur === 0) return i;
  }
  return 0;
}

// Priorité : parenthèses, puis puissances, puis × et ÷, enfin + et −
function calculer(liste) {
  let i = 0;

  function somme() {
    let total = produit();
    while (liste[i] === "+" || liste[i] === "−") {
      total = liste[i++] === "+" ? total + produit() : total - produit();
    }
    return total;
  }

  function produit() {
    let total = puissance();
    while (liste[i] === "×" || liste[i] === "÷") {
      if (liste[i++] === "×") {
        total *= puissance();
      } else {
        const diviseur = puissance();
        if (diviseur === 0) throw new Error("Division par zéro impossible");
        total /= diviseur;
      }
    }
    return total;
  }

  function puissance() {
    const base = valeur();
    if (liste[i] !== "^") return base;
    i++;
    return base ** puissance(); // 2^3^2 se lit 2^(3^2)
  }

  function valeur() {
    if (liste[i] !== "(") return liste[i++];
    i++;
    const resultat = somme();
    i++; // on saute la « ) »
    return resultat;
  }

  return somme();
}

function verifier(nombre) {
  if (Number.isNaN(nombre)) throw new Error("Opération impossible");
  if (!Number.isFinite(nombre)) throw new Error("Nombre trop grand");
  return arrondir(nombre);
}

// Exécute un calcul et affiche le message d'erreur s'il échoue
function essayer(calcul) {
  try {
    return verifier(calcul());
  } catch (e) {
    erreur = e.message;
    termes = [];
    saisie = "";
    termine = true;
    return null;
  }
}

// Valeur à montrer quand rien n'est en cours de saisie
function valeurAffichee() {
  if (saisie !== "") return saisie;
  if (dernier() === ")") {
    try {
      return String(verifier(calculer(termes.slice(debutDuGroupe()))));
    } catch (e) {
      return "0";
    }
  }
  return String(termes.filter((t) => typeof t === "number").pop() ?? 0);
}

function afficher() {
  ecranOperation.textContent = termine ? historique : ecrire(termes);
  const texte = erreur || formater(valeurAffichee());
  ecranResultat.textContent = texte;
  ecranResultat.classList.toggle("long", texte.length > 11);
}

function vider() {
  termes = [];
  saisie = "0";
  historique = "";
  termine = false;
  remplacer = false;
  erreur = "";
}

// Avant d'écrire un nouveau nombre
function preparerNombre() {
  if (termine || erreur) {
    vider();
    saisie = "";
  }
  if (saisie === "" && dernier() === ")") termes.push("×");
  if (remplacer) saisie = "";
  remplacer = false;
}

function ajouterChiffre(chiffre) {
  preparerNombre();
  if (saisie === "0") saisie = chiffre;
  else if (saisie === "-0") saisie = "-" + chiffre;
  else if (saisie.replace(/\D/g, "").length < 12) saisie += chiffre;
}

function ajouterVirgule() {
  preparerNombre();
  if (saisie === "") saisie = "0.";
  else if (saisie === "-0" || !saisie.includes(".")) saisie += ".";
}

function ajouterConstante(nom) {
  preparerNombre();
  saisie = String(arrondir(Math[nom]));
  remplacer = true;
}

function choisirOperateur(operateur) {
  if (erreur) return;
  if (saisie !== "") termes.push(Number(saisie), operateur);
  else if (dernier() === ")") termes.push(operateur);
  else if (dernier() === "(") return;
  else termes[termes.length - 1] = operateur; // le dernier opérateur gagne
  saisie = "";
  termine = false;
  remplacer = false;
}

function ouvrir() {
  if (termine || erreur) vider();
  const intact = termes.length === 0 && saisie === "0";
  if (saisie === "-0") termes.push(-1, "×");
  else if (saisie !== "" && !intact) termes.push(Number(saisie), "×");
  else if (dernier() === ")") termes.push("×");
  termes.push("(");
  saisie = "";
  remplacer = false;
}

function fermer() {
  if (termine || erreur || parenthesesOuvertes() === 0) return;
  if (saisie !== "") termes.push(Number(saisie));
  else if (dernier() === "(") return;
  else if (dernier() !== ")") termes.pop(); // opérateur sans nombre
  termes.push(")");
  saisie = "";
  remplacer = false;
}

// « (2 + 3) » suivi d'une fonction : on remplace le groupe par sa valeur
function extraireGroupe() {
  if (saisie !== "" || dernier() !== ")") return;
  const debut = debutDuGroupe();
  const total = essayer(() => calculer(termes.slice(debut)));
  if (total === null) return;
  termes.splice(debut);
  saisie = String(total);
}

function egal() {
  if (termine || erreur || termes.length === 0) return;

  if (saisie !== "") termes.push(Number(saisie));
  else {
    while (dernier() !== ")" && typeof dernier() !== "number" && termes.length) termes.pop();
    if (termes.length === 0) return vider();
  }
  while (parenthesesOuvertes() > 0) termes.push(")");

  historique = ecrire(termes) + " =";
  const total = essayer(() => calculer(termes));
  termes = [];
  termine = true;
  remplacer = false;
  if (total !== null) saisie = String(total);
}

function retour() {
  if (termine || erreur) return vider();
  if (remplacer) saisie = "0";
  else saisie = saisie.slice(0, -1);
  if (saisie === "" || saisie === "-") saisie = "0";
  remplacer = false;
}

function changerSigne() {
  if (erreur) return vider();
  extraireGroupe();
  if (erreur) return;
  if (saisie === "") saisie = "-0";
  else saisie = saisie.startsWith("-") ? saisie.slice(1) : "-" + saisie;
}

// Sinus, cosinus et tangente, en degrés ou en radians
function trigo(nom, x) {
  const angle = degres ? (x * Math.PI) / 180 : x;
  if (nom === "tan" && Math.abs(Math.cos(angle)) < 1e-12) return NaN;
  const resultat = Math[nom](angle);
  return Math.abs(resultat) < 1e-12 ? 0 : resultat;
}

function factorielle(n) {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity;
  let produit = 1;
  for (let k = 2; k <= n; k++) produit *= k;
  return produit;
}

const fonctions = {
  sin: (x) => trigo("sin", x),
  cos: (x) => trigo("cos", x),
  tan: (x) => trigo("tan", x),
  ln: (x) => (x > 0 ? Math.log(x) : NaN),
  log: (x) => (x > 0 ? Math.log10(x) : NaN),
  racine: Math.sqrt,
  factorielle,
  carre: (x) => x * x,
  inverse: (x) => (x === 0 ? NaN : 1 / x),
  exp: Math.exp,
  pourcent: (x) => x / 100,
};

// Une fonction s'applique au nombre affiché
function appliquer(nom) {
  if (erreur) return;
  extraireGroupe();
  if (erreur || saisie === "") return;
  const x = Number(saisie);
  const total = essayer(() => fonctions[nom](x));
  if (total === null) {
    const symbole = { racine: "√", factorielle: "fact", carre: "carré", inverse: "1 ÷ " }[nom] ?? nom;
    historique = `${symbole}(${formater(x)})`;
    return;
  }
  saisie = String(total);
  termine = false;
  remplacer = true;
}

function changerAngle() {
  degres = !degres;
  boutonAngle.textContent = degres ? "DEG" : "RAD";
}

const actions = {
  vider,
  retour,
  egal,
  ouvrir,
  fermer,
  virgule: ajouterVirgule,
  signe: changerSigne,
  pourcent: () => appliquer("pourcent"),
  angle: changerAngle,
};

// Clics sur les touches
clavier.addEventListener("click", (evenement) => {
  const touche = evenement.target.closest("button");
  if (!touche) return;

  const { chiffre, operateur, action, fonction, constante } = touche.dataset;
  if (chiffre) ajouterChiffre(chiffre);
  else if (operateur) choisirOperateur(operateur);
  else if (fonction) appliquer(fonction);
  else if (constante) ajouterConstante(constante);
  else actions[action]();
  afficher();
});

// Afficher ou cacher les touches scientifiques
boutonMode.addEventListener("click", () => {
  const actif = panneauScientifique.hidden;
  panneauScientifique.hidden = !actif;
  boutonMode.setAttribute("aria-pressed", String(actif));
  document.querySelector(".calculatrice").classList.toggle("avance", actif);
});
boutonMode.addEventListener("mousedown", (evenement) => evenement.preventDefault());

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
  "(": '[data-action="ouvrir"]',
  ")": '[data-action="fermer"]',
  "^": '[data-operateur="^"]',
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
