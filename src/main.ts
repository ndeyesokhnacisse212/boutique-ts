

import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, trierProduits, estTri, panierVersTexte, texteVersPanier } from "./outils.ts";
import { ajouterAuPanier, nombreArticles, retirerDuPanier, quantiteDans, changerQuantite, codeValide, resumeCommande, CODE_PROMO } from "./panier.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";

// 1. Récupérer les éléments de la page. querySelector peut renvoyer null : on vérifie une fois pour toutes.
function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");

const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider-panier");

const choixTri = trouver<HTMLSelectElement>("#tri");

const formPromo = trouver<HTMLFormElement>("#form-promo");
const champPromo = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");


// let panier: LignePanier[] = [];
const CLE_PANIER = "boutique-panier";
let panier: LignePanier[] = texteVersPanier(localStorage.getItem(CLE_PANIER), catalogue);

let tri: Tri = "aucun"

let codeApplique = "";

// 3. Le catalogue
function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const bouton = document.createElement("button");
  bouton.type = "button";
 const reste = produit.stock - quantiteDans(panier, produit.id);
  const ligneStock = document.createElement("p");

if (produit.stock === 0) {
  ligneStock.textContent = "Rupture de stock";
  bouton.textContent = "Épuisé";
  bouton.disabled = true;
} else if (reste === 0) {
  ligneStock.textContent = "Tout le stock est dans votre panier";
  bouton.textContent = "Stock atteint";
  bouton.disabled = true;
} else if (reste <= 3) {
  ligneStock.textContent = `Plus que ${reste} disponible(s)`;
} else {
  ligneStock.textContent = `En stock : ${reste}`;
}
if (!bouton.disabled) {
    bouton.textContent = "Ajouter au panier";
  }

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });

  carte.append(titre, prix, ligneStock, bouton);
  return carte
 
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const filtres = catalogue.filter(
    (produit) =>
      (categorie === "toutes" || produit.categorie === categorie) &&
      produit.nom.toLowerCase().includes(texte)
  );
  return trierProduits(filtres, tri);
}

function afficherCatalogue(): void {
  const produits = produitsAffiches();
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

// 4. Le panier
function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");

  const moins = document.createElement("button");
  moins.type = "button";
  moins.textContent = "-";
  moins.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, -1);
    afficherPanier();
  });

  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  plus.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, 1);
    afficherPanier();
  });

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    afficherPanier();
  });

  const texte = `${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;
  li.append(moins, ` ${ligne.quantite} `, plus, ` ${texte}`, retirer);
  return li;
}

function afficherPanier(): void {
  localStorage.setItem(CLE_PANIER, panierVersTexte(panier));
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  const resume = resumeCommande(panier, codeApplique);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));

  const estVide = panier.length == 0;
  messageVide.hidden = !estVide;
  boutonVider.disabled = estVide;
  afficherCatalogue();
}


// 5. Les filtres : on réaffiche le catalogue à chaque saisie ou changement de catégorie
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

boutonVider.addEventListener("click" , () => {
  if (confirm("Voulez-vous vraiment vider le panier ?")) {
     panier = [] ;
    afficherPanier();
  } 
}
);

choixTri.addEventListener("change", () => {
  const valeur = choixTri.value;
  if (estTri(valeur)) {
    tri = valeur;
    afficherCatalogue();
  }
});

formPromo.addEventListener("submit", (event) => {
  event.preventDefault(); // la page ne se recharge pas
  if (codeValide(champPromo.value)) {
    codeApplique = champPromo.value;
    messagePromo.textContent = `Code ${CODE_PROMO} appliqué : 10 % de remise.`;
  } else {
    codeApplique = "";
    messagePromo.textContent = "Code inconnu.";
  }
  afficherPanier();
});

afficherCatalogue();
afficherPanier();
