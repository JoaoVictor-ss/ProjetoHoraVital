import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
 IonContent,
 IonHeader,
 IonTitle,
 IonSpinner,
 IonItem,
 IonLabel,
 IonCard,
 IonCardHeader,
 IonCardTitle,
 IonCardContent,
 IonButton,
 IonToolbar,
 IonInput,
 IonCheckbox,
 IonBackButton,
 IonButtons } from '@ionic/angular/standalone';
 import { AlertController, NavController } from '@ionic/angular';

@Component({
  selector: 'app-editar-lembrete',
  templateUrl: './editar-lembrete.page.html',
  styleUrls: ['./editar-lembrete.page.scss'],
  standalone: true,
  imports: [IonContent,
IonHeader,
IonTitle,
IonToolbar,
CommonModule,
FormsModule,
IonSpinner,
IonItem,
IonCard,
IonCardHeader,
IonCardTitle,
IonCardContent,
IonButton,
IonLabel,
IonInput,
IonCheckbox,
IonBackButton,
IonButtons], 
})
export class EditarLembretePage implements OnInit {

  uid: string = '';
  lembreteId: string = '';
  carregando: boolean = true;

  lembrete: any ={
    situacao: '',
    medicamentos: [],
    usoContinuo: false,
    dataInicio: '',
    dias: null,
    dataFim: ''
  }

  constructor(
    private route: ActivatedRoute,
    private firestore: Firestore,
    private alertController: AlertController,
    private navCtrl: NavController
  ) {}

  async ngOnInit() {
    this.uid = this.route.snapshot.paramMap.get('uid') ?? '';
    this.lembreteId = this.route.snapshot.paramMap.get('id') || '';
    await this.carregarLembrete();
  }
  async carregarLembrete() {
    try {
      const ref = doc(
        this.firestore, 'users', this.uid, 'lembretes', this.lembreteId);
        const snap = await getDoc(ref);
        
        if(snap.exists()) {
          this.lembrete = snap.data();
          this.lembrete.medicamentos = this.lembrete.medicamentos || [];
          this.lembrete.medicamentos.forEach((m: any) => {
            m.horarios = m.horarios ?? [];
          });
        }

    } catch (error) {
      console.error('Erro ao carregar Lembrete', error);
    }
    
    this.carregando = false;
  }
      

  ajustarHorarioEdicao(med: any) {
    med.horarios = med.horarios || [];

    if (med.vezesPorDia > med.horarios.length) {
      while (med.horarios.length < med.vezesPorDia) {
        med.horarios.push('');
      }
    } else {
      med.horarios = med.horarios.slice(0, med.vezesPorDia);
    }
  }

  adicionarHorario(i: number){
    this.lembrete.medicamentos[i].horarios.push('');
  }

  removerHorario(i:number, h:number) {
    this.lembrete.medicamentos[i].horarios.splice(h, 1);
  }

  calcularDataFim() {
    if (this.lembrete.usoContinuo) {
      this.lembrete.dataFim = '';
      return;
    }

    if (this.lembrete.dataInicio && this.lembrete.dias) {
      const inicio = new Date(this.lembrete.dataInicio);
      inicio.setDate(inicio.getDate() + this.lembrete.dias);
      this.lembrete.dataFim = inicio.toISOString().split('T')[0];
    }
  }

  formatarData(data: string) {
    if(!data) return '';
    const[ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  async salvarAlteracoes() {
    try {
      const ref = doc(this.firestore, 'users', this.uid, 'lembretes', this.lembreteId);

      await updateDoc(ref, this.lembrete);
      const alert = await this.alertController.create({
        header: 'Sucesso',
        message: 'Lembrete Atualizado com sucesso!',
        buttons: ['OK']
      });

      await alert.present();
      this.navCtrl.navigateRoot('/tabs/tabs/tab1');

    } catch (error) {
      console.error('erro ao salvar:', error);
    }
  }
}
