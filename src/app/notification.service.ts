import { Injectable } from '@angular/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { FeedbackService } from './services/feedback.service';
import { ToastController } from '@ionic/angular';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  deviceTokenSubject = new BehaviorSubject<string|null>(null)
  deviceToken$ = this.deviceTokenSubject.asObservable()

  // Observable
  pushNotificationReceivedSubject = new BehaviorSubject<any>(null)
  pushNotificationReceived$ = this.pushNotificationReceivedSubject.asObservable()

  constructor(
    private fs: FeedbackService,
    private toastController: ToastController
  ) { 
    this.register()
  }

  async register(){
    // Request permission to use push notifications
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') {
      throw new Error('User denied permissions!');
    }

    // Initialize event registration



    await PushNotifications.addListener('registrationError', err => {
      console.error('Registration error: ', err.error);
    });

    await PushNotifications.addListener('registration', async (token:{value:string}) => {
      console.log(`Registration token: ${token.value}`);
      this.deviceTokenSubject.next(token.value)
      /*setTimeout(() => {
        this.fs.registerNow({
          message: `Token registered: ${token.value}`,
          color: 'dark',
          type: 'toast',
          position: 'top'
        })
      }, 1000)*/
      /*let toast = await this.toastController.create({
        message: `Token registered: ${token.value}`,
        position: 'top',
        color: 'dark',
        duration: 2000
      })
      await toast.present()
      */
    })

    await PushNotifications.addListener('pushNotificationReceived', async (notification) => {
      this.pushNotificationReceivedSubject.next(notification)
      console.log(`Push notification received: ${JSON.stringify(notification)}`);
    })

    console.log("Calling PushNotifications.register")
    await PushNotifications.register();
  }

  async getDeliveredNotifications(){
    return await PushNotifications.getDeliveredNotifications()
  }
}
