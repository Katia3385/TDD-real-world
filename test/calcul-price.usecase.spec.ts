import {describe, expect, test, beforeEach} from "vitest";
import {DateService, VraiDateService} from "@/DateService";
import {FakeDateService} from "./FakeDateService";
import {MockNotificationService} from "./MockNotificationService";
import {NotificationService} from "@/NotificationService";
class CalculatePriceUseCase {
    constructor(private reductionGateway: ReductionGateway, private dateService: DateService = new VraiDateService(), private notificationService?: NotificationService) {}
    async execute(products: {price: number, name: string, quantity: number}[], codes: string[] = []): Promise<number> {
       // return 0; Test1 Red
        // Test 1 : implémentation de return pour bien recuperer le prix de produit de test 1
        let totalPrixProducts = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

        for (const code of codes) {
            const reduction = await this.reductionGateway.getReductionByCode(code);
            if (reduction) {
                totalPrixProducts = this.appliquerReduction(reduction, totalPrixProducts, products);
            }
        }

        if (totalPrixProducts < 1) totalPrixProducts = 1;
        this.notificationService?.notify(totalPrixProducts);
        return totalPrixProducts;
    }

    private appliquerReduction(
        reduction: {type: string, amount: number, MontantMinExigible?: number},
        total: number,
        products: {price: number, name: string, quantity: number}[]
    ): number
    {
        switch (reduction.type) {
            case 'FIXE':
                if (!reduction.MontantMinExigible || total >= reduction.MontantMinExigible) {
                    return total - reduction.amount;
                }
                return total;
            case 'POURCENTAGE':
                return total - (reduction.amount / 100) * total;
            case '1OFFERT':
                return products.reduce((sum, p) => {
                    const paidQuantity = Math.ceil(p.quantity / 2);
                    return sum + p.price * paidQuantity;
                }, 0);
            case 'BLACKFRIDAY':
                if (this.dateService.isBlackFriday()) {
                    return total - (reduction.amount / 100) * total;
                }
                return total;
            default:
                return total;
        }
    }
}


interface ReductionGateway {
    getReductionByCode(code: string): Promise<{type: string, amount: number,MontantMinExigible?: number}>;
}

//pour faire passer le Test 8 le probleme Stub retourne un tableau mais la gateway attend un objet unique so on fait object-cle-Value
class StubReductionGateway implements ReductionGateway {
    public reduction: {
                        [code: string]: {type: string, amount: number,MontantMinExigible?: number}
                       } = {};
    getReductionByCode(code: string): Promise<{type: string, amount: number,MontantMinExigible?: number}> {
        return Promise.resolve(this.reduction[code]);
    }
}

describe("CalculatePriceUseCase", () => {
    let reductionGateway: StubReductionGateway;
    let calculatePrice: CalculatePriceUseCase;

    beforeEach(() => {
        reductionGateway = new StubReductionGateway();
        calculatePrice = new CalculatePriceUseCase(reductionGateway);
    });

    // Test 1 : un produit sans code promo
    test("1 produit sans code promo ", async () => {
        // Given
        const product = [{price: 10, name: "product1", quantity: 1}];
        // when
        const result=await calculatePrice.execute(product);
        // then
        expect(result).toBe(10);
    });
    //Test2 on test many products avec plsrs quantites
    test("2 produits many quantities no promo pour l'instant ", async () => {
        //Given
        const products = [
            {price: 10, name: "product1", quantity: 2},
            {price: 5, name: "product2", quantity: 3}
        ];
        //When
        const result = await calculatePrice.execute(products);
        //Then
        expect(result).toBe(35);
    });
    // Test 3 : un produit avec code promo de réduction fixe
    test("1 produit avec code promo reduction fixe", async () => {
        // Given
        reductionGateway.reduction ={"codeFixe30": {type: "FIXE", amount: 30}};
        const products = [{price: 100, name: "product1", quantity: 1}];

        // When
        const result = await calculatePrice.execute(products, ["codeFixe30"]);

        // Then
        expect(result).toBe(70);
    });
    //Test4 pour les reduction Fixe ne jamais amener le prixTotal < 1 euro
     test("Cas reduction fixe si PrixFinal==0--> 1euro", async () => {
         // Given
         reductionGateway.reduction ={"codeFixe30": {type: "FIXE", amount: 30}};
         const products = [{price: 30, name: "product1", quantity: 1}];

         // When
         const result = await calculatePrice.execute(products, ["codeFixe30"]);

         // Then
         expect(result).toBe(1);
     });
     //pourcentage now
    //test5:1 produit avec reduction en pourcentage
    test("1 produit avec code promo reduction pourcentage",async ()=>{
        // Given
        reductionGateway.reduction ={"codePourcentage10": {type: "POURCENTAGE", amount: 10}};
        const products = [{price: 100, name: "product1", quantity: 1}];
        // When
        const result = await calculatePrice.execute(products, ["codePourcentage10"]);
        // Then
        expect(result).toBe(90);
    });
    //Test6: min 1 euro le prixFinzl
    test("Cas reduction pourcentage pour 1 produit le prixFinal>=1 euro ",async ()=>{
        // Given
        reductionGateway.reduction = {"codePourcentage10": {type: "POURCENTAGE", amount: 100}};
        const products = [{price: 100, name: "product1", quantity: 1}];
        // When
        const result = await calculatePrice.execute(products, ["codePourcentage10"]);
        // Then
        expect(result).toBe(1);
    });
    //Test7:many products with reduction Fixe
    test("Cas reduction fixe sur many products", async () => {
        // Given
        reductionGateway.reduction = {"codeFixe30": {type: "FIXE", amount: 30}};
        const products = [{price: 100, name: "product1", quantity: 1},{price: 50, name: "product2", quantity: 2}];

        // When
        const result = await calculatePrice.execute(products, ["codeFixe30"]);

        // Then
        expect(result).toBe(170);
    });
    //Test 8  Many code promo fixe et pourcentage en meme temps
    test("Cas code promo fixe+poucentage",async ()=>{
        // Given
        reductionGateway.reduction = {
            "codeFixe30": {type: "FIXE", amount: 30},
            "codePourcentage10": {type: "POURCENTAGE", amount: 10}
        };
        const product = [{price: 100, name: "product1", quantity: 1}];
        // When
        const result = await calculatePrice.execute(product, ["codeFixe30","codePourcentage10"]);

        // Then
        expect(result).toBe(63);

    });
    //Test9 1 Achete 1 offert
    test("Cas 1 Achete -- > 1 Offert ",async ()=>{
        //Given
        reductionGateway.reduction = {"1Offert": {type: "1OFFERT", amount: 30}};
        const product = [{price: 100, name: "product1", quantity: 2}];
        //When
        const result = await calculatePrice.execute(product, ["1Offert"]);
        //Then
        expect(result).toBe(100);
    });
    //Test 10 many Produit On applique 1 achet 1 offertt
    test("Cas 1 Achet --1Offert sur plsrs Produits nombre des produits achete non paire",async () => {
        //Given
        reductionGateway.reduction = {"1Offert": {type: "1OFFERT", amount: 30}};
        const product = [{price: 100, name: "product1", quantity: 3}];
        //When
        const result = await calculatePrice.execute(product, ["1Offert"]);
        //Then
        expect(result).toBe(200);
    });
    //Test 11 BlackFriday j'ai deja implemente un fake pour les date
    test("Cas BlackFriday avec 1 produit",async () => {
        //Given
        reductionGateway.reduction = {"blackFriday": {type: "BLACKFRIDAY", amount: 50}};
        const product = [{price: 100, name: "product1", quantity: 1}];
        calculatePrice = new CalculatePriceUseCase(reductionGateway, new FakeDateService(true));
        ///When
        const result = await calculatePrice.execute(product, ["blackFriday"]);
        //Then
        expect(result).toBe(50);
    });
    //Test 12 on est pas en Blackfriday
    test("Cas no BlackFriday avec 1 produit",async () => {
        //Given
        reductionGateway.reduction = {"blackFriday": {type: "BLACKFRIDAY", amount: 50}};
        const product = [{price: 100, name: "product1", quantity: 1}];
        calculatePrice = new CalculatePriceUseCase(reductionGateway, new FakeDateService(false));
        ///When
        const result = await calculatePrice.execute(product, ["blackFriday"]);
        //Then
        expect(result).toBe(100);
    });
    //Test 13 Appliquer une reduction si le montant total de la commande depasse certain montant like " un seuil"
   test("Cas ne pas Appliquer une reduction si montant total depasse pas un seuil min",async () => {
       //Given
       reductionGateway.reduction = {"codeFixe30": {type: "FIXE", amount: 30, MontantMinExigible:150}};
       const product = [{price: 100, name: "product1", quantity: 1}];
       ///When
       const result = await calculatePrice.execute(product, ["codeFixe30"]);
       //Then
       expect(result).toBe(100);
   });
   //Test14
    test("Cas Appliquer une reduction si montant total depasse un seuil min",async () => {
        //Given
        reductionGateway.reduction = {"codeFixe30": {type: "FIXE", amount: 30, MontantMinExigible:60}};
        const product = [{price: 100, name: "product1", quantity: 1}];
        ///When
        const result = await calculatePrice.execute(product, ["codeFixe30"]);
        //Then
        expect(result).toBe(70);
    });
    //Test 15 notifier un client apres calcul de prix
    test("Cas notification envoyée apres calcul de prix",async ()=>{
        // Given
        const mockNotification = new MockNotificationService();
        reductionGateway.reduction = {"codeFixe30": {type: "FIXE", amount: 30}};
        calculatePrice = new CalculatePriceUseCase(reductionGateway, new VraiDateService(), mockNotification);
        const product = [{price: 100, name: "product1", quantity: 1}];

        // When
        const result = await calculatePrice.execute(product, ["codeFixe30"]);

        // Then
        expect(result).toBe(70);
        expect(mockNotification.notifyCalledWith).toBe(70);
    });
});