package io.ionic.starter;

import android.util.Log;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/*
public class MyFirebaseMessagingService extends FirebaseMessagingService{
  private static final String TAG = "MyFirebaseMsgService";

  @Override
  public void onMessageReceived(RemoteMessage remoteMessage){
    Log.d(TAG, "From: " + remoteMessage.getFrom());

    // Check if message contains a data payload
    if (!remoteMessage.getData().isEmpty()){
      Log.d(TAG, "Message data payload: " + remoteMessage.getData());
    }

    // Check if message contains a notification payload
    if (remoteMessage.getNotification() != null){
      Log.d(TAG, "Message Notification Body: " + remoteMessage.getNotification().getBody());
    }

  }
}
*/
